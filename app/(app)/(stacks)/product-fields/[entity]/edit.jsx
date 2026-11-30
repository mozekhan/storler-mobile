// app/(app)/(stacks)/product-fields/[entity]/edit.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';
import Input from '../../../../../components/ui/Input';

const ALL_FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'longtext', label: 'Long Text' },
  { value: 'number', label: 'Number' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'currency', label: 'Currency' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Dropdown' },
  { value: 'multiselect', label: 'Multi-select' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'boolean', label: 'Yes/No' },
  { value: 'url', label: 'URL' },
  { value: 'barcode', label: 'Barcode' },
];

const PRICING_FIELD_TYPES = [
  { value: 'currency', label: 'Currency' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'number', label: 'Number' },
  { value: 'text', label: 'Text' },
];

export default function FieldEditScreen() {
  const { entity, key } = useLocalSearchParams();
  const router = useRouter();
  const isEdit = !!key;
  const isPricing = entity === 'pricing';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existingFields, setExistingFields] = useState([]);
  const [form, setForm] = useState({
    key: '',
    label: '',
    type: isPricing ? 'currency' : 'text',
    required: false,
    visible: true,
    order: 0,
    optionsText: '',
    description: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/product-field-config/${entity}`);
        const fields = res.data.data.fields || [];
        setExistingFields(fields);
        if (isEdit) {
          const f = fields.find((x) => x.key === key);
          if (f) {
            setForm({
              key: f.key,
              label: f.label,
              type: f.type,
              required: !!f.required,
              visible: f.visible !== false,
              order: f.order || 0,
              optionsText: (f.options || []).join(', '),
              description: f.description || '',
            });
          } else {
            Alert.alert('Not found', 'Field no longer exists', [
              { text: 'OK', onPress: () => router.back() },
            ]);
          }
        } else {
          setForm((prev) => ({ ...prev, order: fields.length + 1 }));
        }
      } catch {
        Alert.alert('Error', 'Failed to load field config');
      } finally {
        setLoading(false);
      }
    })();
  }, [entity, key, isEdit, router]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.label.trim()) return Alert.alert('Error', 'Label is required');

    const finalKey = isEdit
      ? key
      : form.key.trim() ||
        form.label
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/[^a-z0-9_]/g, '');

    if (!/^[a-z][a-z0-9_]*$/.test(finalKey)) {
      return Alert.alert(
        'Invalid key',
        'Field key must start with a letter and contain only lowercase letters, numbers, and underscores',
      );
    }

    // Duplicate key check (for new fields)
    if (!isEdit && existingFields.some((f) => f.key === finalKey)) {
      return Alert.alert('Duplicate key', 'A field with this key already exists');
    }

    const fieldData = {
      key: finalKey,
      label: form.label.trim(),
      type: form.type,
      required: form.required,
      visible: form.visible,
      order: form.order,
      options: ['select', 'multiselect'].includes(form.type)
        ? form.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      description: form.description,
      isSystem: false,
    };

    if (['select', 'multiselect'].includes(form.type) && fieldData.options.length === 0) {
      return Alert.alert('Missing options', 'Dropdown fields need at least one option');
    }

    const updated = isEdit
      ? existingFields.map((f) => (f.key === key ? fieldData : f))
      : [...existingFields, fieldData];

    setSaving(true);
    try {
      await api.put(`/product-field-config/${entity}`, { fields: updated });
      router.back();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title={isEdit ? 'Edit Field' : 'New Field'} showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }

  const fieldTypes = isPricing ? PRICING_FIELD_TYPES : ALL_FIELD_TYPES;

  return (
    <Screen
      header={<ScreenHeader title={isEdit ? 'Edit Field' : 'New Field'} showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Input
          label="Label *"
          value={form.label}
          onChangeText={(v) => set('label', v)}
          placeholder="e.g. Size, Color, Batch Number"
          autoCapitalize="words"
        />

        {!isEdit && (
          <Input
            label="Key"
            value={form.key}
            onChangeText={(v) => set('key', v.toLowerCase())}
            placeholder="Auto-generated from label"
            autoCapitalize="none"
            helperText="Lowercase letters, numbers, underscores only"
          />
        )}

        <Text style={styles.label}>Type</Text>
        <View style={styles.chipGrid}>
          {fieldTypes.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[styles.chip, form.type === t.value && styles.chipActive]}
              onPress={() => set('type', t.value)}
            >
              <Text style={[styles.chipText, form.type === t.value && styles.chipTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {['select', 'multiselect'].includes(form.type) && (
          <View style={{ marginTop: spacing[4] }}>
            <Input
              label="Options *"
              value={form.optionsText}
              onChangeText={(v) => set('optionsText', v)}
              placeholder="Small, Medium, Large"
              helperText="Comma-separated values"
            />
          </View>
        )}

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Required</Text>
            <Text style={styles.switchHint}>Users must fill this when creating a product</Text>
          </View>
          <Switch value={form.required} onValueChange={(v) => set('required', v)} />
        </View>

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Visible</Text>
            <Text style={styles.switchHint}>Show this field in forms</Text>
          </View>
          <Switch value={form.visible} onValueChange={(v) => set('visible', v)} />
        </View>

        <Input
          label="Description"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          placeholder="Optional hint shown under the field"
          multiline
          numberOfLines={2}
        />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          style={{ marginTop: spacing[4] }}
        >
          {isEdit ? 'Save Changes' : 'Add Field'}
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginTop: spacing[2],
    marginBottom: spacing[2],
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: typography.size.sm, color: colors.gray[700] },
  chipTextActive: { color: colors.white, fontWeight: typography.weight.medium },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  switchLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
  },
  switchHint: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
});