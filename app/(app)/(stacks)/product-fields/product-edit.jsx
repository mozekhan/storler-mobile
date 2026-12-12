// app/(app)/(stacks)/product-fields/product-edit.jsx
import React, { useState, useEffect } from "react";
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Switch,
  StyleSheet,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import CustomHeader from "../../../../components/ui/CustomHeader";
import ProductFieldConfigService from "../../../../services/productFieldConfigService";
import {
  Colors,
  Spacing,
  Typography,
  BorderRadius,
} from "../../../../constants/theme";

const FIELD_TYPES = [
  "text",
  "longtext",
  "number",
  "decimal",
  "currency",
  "date",
  "select",
  "checkbox",
  "url",
];

export default function ProductFieldEditScreen() {
  const router = useRouter();
  const { key } = useLocalSearchParams();
  const isEdit = !!key;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [existingFields, setExistingFields] = useState([]);
  const [form, setForm] = useState({
    key: "",
    label: "",
    type: "text",
    required: false,
    visible: true,
    order: 0,
    options: [],
    optionsText: "",
    description: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const config = await ProductFieldConfigService.getProductConfig();
        setExistingFields(config.fields || []);
        if (isEdit) {
          const f = config.fields.find((x) => x.key === key);
          if (f) {
            setForm({
              ...f,
              optionsText: (f.options || []).join(", "),
            });
          }
        } else {
          setForm((prev) => ({
            ...prev,
            order: (config.fields || []).length + 1,
          }));
        }
      } catch (err) {
        Alert.alert("Error", err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [key, isEdit]);

  const handleSave = async () => {
    if (!form.label.trim()) return Alert.alert("Error", "Label is required");
    const newKey = isEdit
      ? key
      : form.key.trim() ||
        form.label
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "_")
          .replace(/[^a-z0-9_]/g, "");
    if (!/^[a-z][a-z0-9_]*$/.test(newKey)) {
      return Alert.alert(
        "Error",
        "Field key must start with a letter and contain only lowercase letters, numbers, and underscores",
      );
    }

    const field = {
      key: newKey,
      label: form.label.trim(),
      type: form.type,
      required: form.required,
      visible: form.visible,
      order: form.order,
      options:
        form.type === "select" || form.type === "multiselect"
          ? form.optionsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      description: form.description,
      isSystem: false,
    };

    setSaving(true);
    try {
      const updated = isEdit
        ? existingFields.map((f) => (f.key === key ? field : f))
        : [...existingFields, field];
      await ProductFieldConfigService.updateProductConfig(updated);
      router.back();
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <CustomHeader title={isEdit ? "Edit Field" : "New Field"} showBack />
        <View style={styles.centered}>
          <StorlerLoader />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CustomHeader title={isEdit ? "Edit Field" : "New Field"} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Label</Text>
        <TextInput
          style={styles.input}
          value={form.label}
          onChangeText={(v) => setForm({ ...form, label: v })}
          placeholder="e.g. Brand"
        />

        {!isEdit && (
          <>
            <Text style={styles.label}>Key (auto-generated if blank)</Text>
            <TextInput
              style={styles.input}
              value={form.key}
              onChangeText={(v) => setForm({ ...form, key: v })}
              placeholder="brand"
              autoCapitalize="none"
            />
          </>
        )}

        <Text style={styles.label}>Type</Text>
        <View style={styles.chipRow}>
          {FIELD_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, form.type === t && styles.chipActive]}
              onPress={() => setForm({ ...form, type: t })}
            >
              <Text
                style={[
                  styles.chipText,
                  form.type === t && styles.chipTextActive,
                ]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {(form.type === "select" || form.type === "multiselect") && (
          <>
            <Text style={styles.label}>Options (comma-separated)</Text>
            <TextInput
              style={styles.input}
              value={form.optionsText}
              onChangeText={(v) => setForm({ ...form, optionsText: v })}
              placeholder="Small, Medium, Large"
            />
          </>
        )}

        <View style={styles.switchRow}>
          <Text style={styles.label}>Required</Text>
          <Switch
            value={form.required}
            onValueChange={(v) => setForm({ ...form, required: v })}
          />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.label}>Visible</Text>
          <Switch
            value={form.visible}
            onValueChange={(v) => setForm({ ...form, visible: v })}
          />
        </View>

        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          value={form.description}
          onChangeText={(v) => setForm({ ...form, description: v })}
          multiline
        />

        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? "Saving…" : "Save field"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  content: { padding: Spacing.md },
  label: {
    fontSize: Typography.sm,
    fontWeight: "500",
    color: Colors.gray700,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.md,
    backgroundColor: Colors.white,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray200,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: Typography.sm, color: Colors.gray700 },
  chipTextActive: { color: Colors.white },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.md,
  },
  saveButton: {
    marginTop: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  saveButtonText: {
    color: Colors.white,
    fontWeight: "600",
    fontSize: Typography.md,
  },
});
