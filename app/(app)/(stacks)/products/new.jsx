// app/(app)/(stacks)/products/new.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Alert } from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import ProductStudioSection from '../../../../components/ProductStudioSection';
import { UsageLimitIndicator } from '../../../../components/subscription';
import { getUserFriendlyErrorMessage, isUpgradeHandled } from '../../../../utils/errorNormalizer';
import api from '../../../../services/api';

export default function NewProductScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productFields, setProductFields] = useState([]);
  const [pricingFields, setPricingFields] = useState([]);
  const [form, setForm] = useState({ customFields: {}, customPricing: {} });

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [pRes, prRes] = await Promise.all([
          api.get('/product-field-config/product'),
          api.get('/product-field-config/pricing'),
        ]);
        setProductFields(pRes.data.data.fields || []);
        const loadedPricing = prRes.data.data.fields || [];
        setPricingFields(
          loadedPricing.length > 0
            ? loadedPricing
            : [
                { key: 'unitPrice', label: 'Unit Price', type: 'currency', required: true, visible: true },
                { key: 'costPrice', label: 'Cost Price', type: 'currency', required: false, visible: true },
                { key: 'taxRate', label: 'Tax Rate (%)', type: 'decimal', required: false, visible: true },
              ],
        );
      } catch (err) {
        setPricingFields([
          { key: 'unitPrice', label: 'Unit Price', type: 'currency', required: true, visible: true },
          { key: 'costPrice', label: 'Cost Price', type: 'currency', required: false, visible: true },
          { key: 'taxRate', label: 'Tax Rate (%)', type: 'decimal', required: false, visible: true },
        ]);
        Alert.alert('Warning', 'Could not load custom fields; using default pricing fields.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setCustom = (key, value) =>
    setForm((f) => ({ ...f, customFields: { ...f.customFields, [key]: value } }));
  const setPricing = (key, value) =>
    setForm((f) => ({ ...f, customPricing: { ...f.customPricing, [key]: Number(value) || 0 } }));

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        category: form.category,
        description: form.description,
        unitPrice: Number(form.customPricing.unitPrice || 0),
        costPrice: Number(form.customPricing.costPrice || 0),
        taxRate: Number(form.customPricing.taxRate || 0),
        customFields: form.customFields,
        customPricing: form.customPricing,
        initialQuantity: Number(form.initialQuantity || 0),
        imageUrl: form.imageUrl || undefined,
        originalImageUrl: form.originalImageUrl || undefined,
        enhancedImageUrl: form.enhancedImageUrl || undefined,
        activeImageVersion: form.activeImageVersion || undefined,
        enhancementStyle: form.enhancementStyle || undefined,
        lastJobId: form.lastJobId || undefined,
      };
      await api.post('/products', payload);
      Alert.alert('Success', 'Product created', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        Alert.alert('Unable to Create Product', getUserFriendlyErrorMessage(err, 'Could not create product. Please check your details and try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="New Product" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <UsageLimitIndicator limitKey="products" label="Products" returnTo="/(app)/(stacks)/products/new" />
        <ProductStudioSection
          productName={form.name || ''}
          category={form.category || ''}
          description={form.description || ''}
          onStudioChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        />

        {/* Base fields */}
        <Text style={styles.sectionTitle}>Basic information</Text>
        <Input
          label="SKU"
          value={form.sku}
          onChangeText={(v) => set('sku', v.toUpperCase())}
          placeholder="e.g. ELE-TVS-001"
          autoCapitalize="characters"
          required
        />
        <Input
          label="Product Name"
          value={form.name}
          onChangeText={(v) => set('name', v)}
          placeholder="e.g. Samsung 55-inch Smart TV"
          required
        />
        <Input
          label="Category"
          value={form.category}
          onChangeText={(v) => set('category', v)}
          placeholder="e.g. Electronics"
          required
        />
        <Input
          label="Description"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          placeholder="Optional description"
          multiline
          numberOfLines={3}
        />

        {/* Custom fields — dynamically rendered */}
        {productFields.filter((f) => !f.isSystem).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>More details</Text>
            {productFields.filter((f) => !f.isSystem && f.visible !== false).map((field) => (
              <CustomField
                key={field.key}
                field={field}
                value={form.customFields[field.key]}
                onChange={(v) => setCustom(field.key, v)}
              />
            ))}
          </>
        )}

        {/* Pricing fields */}
        <Text style={styles.sectionTitle}>Pricing</Text>
        {pricingFields
          .filter((f) => f.visible !== false)
          .map((field) => (
            <CustomField
              key={field.key}
              field={field}
              value={form.customPricing[field.key]}
              onChange={(v) => setPricing(field.key, v)}
              forceNumeric
            />
          ))}

        <Text style={styles.sectionTitle}>Stock</Text>
        <Input
          label="Initial Quantity"
          value={String(form.initialQuantity || '')}
          onChangeText={(v) => set('initialQuantity', v.replace(/[^0-9]/g, ''))}
          placeholder="0"
          keyboardType="numeric"
          helperText="Optional — can be adjusted later"
        />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          icon={<Plus size={18} color={colors.white} />}
          style={{ marginTop: spacing[6] }}
        >
          Create Product
        </Button>
      </ScrollView>
    </Screen>
  );
}

function CustomField({ field, value, onChange, forceNumeric = false }) {
  const numeric = forceNumeric || ['number', 'decimal', 'currency'].includes(field.type);

  switch (field.type) {
    case 'checkbox':
    case 'boolean':
      return (
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{field.label}</Text>
          <Switch value={!!value} onValueChange={onChange} />
        </View>
      );

    case 'select':
      return (
        <View style={styles.fieldContainer}>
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

    case 'longtext':
      return (
        <Input
          label={field.label}
          value={value || ''}
          onChangeText={onChange}
          multiline
          numberOfLines={4}
          required={field.required}
        />
      );

    default:
      return (
        <Input
          label={field.label}
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={onChange}
          placeholder={field.description}
          keyboardType={numeric ? 'decimal-pad' : 'default'}
          required={field.required}
          helperText={field.description}
        />
      );
  }
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: spacing[4],
    marginBottom: spacing[3],
  },
  fieldContainer: { marginBottom: spacing[4] },
  fieldLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginBottom: spacing[2],
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
    fontWeight: typography.weight.medium,
  },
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
});