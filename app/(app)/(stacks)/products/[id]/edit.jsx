// app/(app)/(stacks)/products/[id]/edit.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Save } from 'lucide-react-native';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';
import Input from '../../../../../components/ui/Input';
import ProductStudioSection from '../../../../../components/ProductStudioSection';

export default function EditProductScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [productFields, setProductFields] = useState([]);
  const [pricingFields, setPricingFields] = useState([]);
  const [form, setForm] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, prRes, prodRes] = await Promise.all([
          api.get('/product-field-config/product'),
          api.get('/product-field-config/pricing'),
          api.get(`/products/${id}`),
        ]);
        setProductFields(pRes.data.data.fields || []);
        setPricingFields(prRes.data.data.fields || []);
        const p = prodRes.data.data;
        setForm({
          sku: p.sku || '',
          name: p.name || '',
          category: p.category || '',
          description: p.description || '',
          isActive: p.isActive !== false,
          customFields: { ...(p.customFields || {}) },
          customPricing: { ...(p.customPricing || {}) },
          // Prime the pricing map with known fields
          unitPrice: p.unitPrice || 0,
          costPrice: p.costPrice || 0,
          taxRate: p.taxRate || 0,
          imageUrl: p.imageUrl || null,
          originalImageUrl: p.originalImageUrl || p.imageUrl || null,
          enhancedImageUrl: p.enhancedImageUrl || null,
          activeImageVersion: p.activeImageVersion || (p.imageUrl ? 'ORIGINAL' : 'NONE'),
          enhancementStyle: p.enhancementStyle || 'AUTO STUDIO',
          processingStatus: p.processingStatus || 'NONE',
        });
      } catch {
        Alert.alert('Error', 'Failed to load product');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setCustom = (key, value) =>
    setForm((f) => ({ ...f, customFields: { ...f.customFields, [key]: value } }));
  const setPricing = (key, value) => {
    const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
    setForm((f) => ({
      ...f,
      customPricing: { ...f.customPricing, [key]: cleaned },
      ...(key === 'unitPrice' || key === 'costPrice' || key === 'taxRate'
        ? { [key]: cleaned }
        : {}),
    }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const parsedCustomPricing = {};
      Object.entries(form.customPricing || {}).forEach(([k, v]) => {
        parsedCustomPricing[k] = Number(v) || 0;
      });
      await api.put(`/products/${id}`, {
        name: form.name,
        category: form.category,
        description: form.description,
        isActive: form.isActive,
        unitPrice: Number(form.unitPrice) || 0,
        costPrice: Number(form.costPrice) || 0,
        taxRate: Number(form.taxRate) || 0,
        customFields: form.customFields,
        customPricing: parsedCustomPricing,
      });
      const { usePricingStore } = require('../../../../stores/pricingStore');
      usePricingStore.getState().invalidate().catch(() => {});
      Alert.alert('Saved', 'Product updated', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <Screen header={<ScreenHeader title="Edit Product" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="Edit Product" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <ProductStudioSection
          productId={id}
          productName={form.name}
          category={form.category}
          description={form.description}
          initialOriginalUrl={form.originalImageUrl}
          initialEnhancedUrl={form.enhancedImageUrl}
          initialActiveVersion={form.activeImageVersion}
          initialStyle={form.enhancementStyle}
          initialStatus={form.processingStatus}
          onStudioChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        />

        <Text style={styles.sectionTitle}>Basic information</Text>

        <Input
          label="SKU"
          value={form.sku}
          onChangeText={() => {}}
          editable={false}
          helperText="SKU cannot be changed after creation"
        />
        <Input
          label="Product Name"
          value={form.name}
          onChangeText={(v) => set('name', v)}
          required
        />
        <Input
          label="Category"
          value={form.category}
          onChangeText={(v) => set('category', v)}
          required
        />
        <Input
          label="Description"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          multiline
          numberOfLines={3}
        />

        {/* Custom fields */}
        {productFields.filter((f) => !f.isSystem && f.visible !== false).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>More details</Text>
            {productFields
              .filter((f) => !f.isSystem && f.visible !== false)
              .map((field) => (
                <CustomField
                  key={field.key}
                  field={field}
                  value={form.customFields[field.key]}
                  onChange={(v) => setCustom(field.key, v)}
                />
              ))}
          </>
        )}

        {/* Pricing */}
        <Text style={styles.sectionTitle}>Pricing</Text>
        {pricingFields
          .filter((f) => f.visible !== false)
          .map((field) => (
            <CustomField
              key={field.key}
              field={field}
              value={
                form.customPricing[field.key] !== undefined
                  ? form.customPricing[field.key]
                  : form[field.key]
              }
              onChange={(v) => setPricing(field.key, v)}
              forceNumeric
            />
          ))}

        {/* Status */}
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.switchHint}>Inactive products are hidden from lists</Text>
          </View>
          <Switch value={form.isActive} onValueChange={(v) => set('isActive', v)} />
        </View>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          icon={<Save size={18} color={colors.white} />}
          style={{ marginTop: spacing[4] }}
        >
          Save Changes
        </Button>
      </ScrollView>
    </Screen>
  );
}

function CustomField({ field, value, onChange, forceNumeric = false }) {
  const numeric = forceNumeric || ['number', 'decimal', 'currency'].includes(field.type);

  if (field.type === 'checkbox' || field.type === 'boolean') {
    return (
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>{field.label}</Text>
        <Switch value={!!value} onValueChange={onChange} />
      </View>
    );
  }

  if (field.type === 'select') {
    return (
      <View style={{ marginBottom: spacing[4] }}>
        <Text style={styles.fieldLabel}>{field.label}</Text>
        <View style={styles.chipRow}>
          {(field.options || []).map((opt) => (
            <TouchableOpacity
              key={opt}
              onPress={() => onChange(opt)}
              style={[styles.chip, value === opt && styles.chipActive]}
            >
              <Text style={[styles.chipText, value === opt && styles.chipTextActive]}>
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  if (field.type === 'longtext') {
    return (
      <Input
        label={field.label}
        value={value || ''}
        onChangeText={onChange}
        multiline
        numberOfLines={4}
      />
    );
  }

  return (
    <Input
      label={field.label}
      value={value !== undefined && value !== null ? String(value) : ''}
      onChangeText={onChange}
      keyboardType={numeric ? 'decimal-pad' : 'default'}
      required={field.required}
      helperText={field.description}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing[4],
    marginBottom: spacing[3],
  },
  fieldLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginBottom: spacing[2],
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3], paddingVertical: spacing[2],
    borderRadius: radius.full, backgroundColor: colors.gray[100],
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: typography.size.sm, color: colors.gray[700] },
  chipTextActive: { color: colors.white },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    marginBottom: spacing[2],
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