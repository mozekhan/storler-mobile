// app/(app)/(stacks)/products/[id]/edit.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Save } from 'lucide-react-native';
import api from '../../../../../services/api';
import { isUpgradeHandled, getUserFriendlyErrorMessage } from '../../../../../utils/errorNormalizer';
import {
  colors, spacing, typography, radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';
import { ScreenPermissionGuard } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';
import Input from '../../../../../components/ui/Input';
import CategoryPicker from '../../../../../components/ui/CategoryPicker';
import ProductStudioSection from '../../../../../components/ProductStudioSection';
import { useSubscription } from '../../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../../stores/upgradePromptStore';
import { Crown } from 'lucide-react-native';

export default function EditProductScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { hasFeature, planCode } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);
  const canConfigurePricing = hasFeature('customPricing');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [productFields, setProductFields] = useState([]);
  const [pricingFields, setPricingFields] = useState([]);
  const [form, setForm] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, prRes, prodRes] = await Promise.all([
          api.get('/product-field-config/product').catch(() => ({ data: { data: { fields: [] } } })),
          api.get('/product-field-config/pricing').catch(() => ({ data: { data: { fields: [] } } })),
          api.get(`/products/${id}`),
        ]);
        setProductFields(pRes?.data?.data?.fields || []);
        setPricingFields(prRes?.data?.data?.fields || []);
        const p = prodRes.data.data;
        setForm({
          sku: p.sku || '',
          name: p.name || '',
          category: p.category || '',
          subCategory: p.subCategory || '',
          description: p.description || '',
          isActive: p.isActive !== false,
          customFields: { ...(p.customFields || {}) },
          customPricing: { ...(p.customPricing || {}) },
          // Prime the pricing map with known fields
          unitPrice: p.unitPrice || 0,
          costPrice: p.costPrice || 0,
          taxRate: p.taxRate || 0,
          pricingMode: p.pricingMode && p.pricingMode !== 'INHERIT' ? p.pricingMode : 'INHERIT_BUSINESS',
          imageUrl: p.imageUrl || null,
          originalImageUrl: p.originalImageUrl || p.imageUrl || null,
          enhancedImageUrl: p.enhancedImageUrl || null,
          activeImageVersion: p.activeImageVersion || (p.imageUrl ? 'ORIGINAL' : 'NONE'),
          enhancementStyle: p.enhancementStyle || 'AUTO STUDIO',
          processingStatus: p.processingStatus || 'NONE',
        });
      } catch (err) {
        if (!isUpgradeHandled(err)) {
          Alert.alert('Error', getUserFriendlyErrorMessage(err, 'Failed to load product'));
        }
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
        subCategory: form.subCategory?.trim() || '',
        description: form.description,
        isActive: form.isActive,
        unitPrice: Number(form.unitPrice) || 0,
        costPrice: Number(form.costPrice) || 0,
        taxRate: Number(form.taxRate) || 0,
        customFields: form.customFields,
        customPricing: parsedCustomPricing,
        ...(canConfigurePricing ? { pricingMode: form.pricingMode || 'INHERIT_BUSINESS' } : {}),
      });
      const { usePricingStore } = require('../../../../stores/pricingStore');
      usePricingStore.getState().invalidate().catch(() => {});
      Alert.alert('Saved', 'Product updated', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (isUpgradeHandled(err)) return;
      Alert.alert('Error', getUserFriendlyErrorMessage(err, 'Failed to save product'));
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
    <ScreenPermissionGuard
      anyOf={[Permissions.PRODUCT_UPDATE]}
      title="Permission Restricted"
      message="Your current role does not have permission to edit products. Contact your business administrator for assistance."
    >
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="Edit Product" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
        <CategoryPicker
          label="Category"
          value={form.category || ''}
          onChange={(v) => set('category', v)}
          required
        />
        <Input
          label="Subcategory (Optional)"
          value={form.subCategory || ''}
          onChangeText={(v) => set('subCategory', v)}
          placeholder="Optional subcategory"
        />
        <Input
          label="Description (Optional)"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          multiline
          numberOfLines={3}
        />

        {/* Custom fields (exclude duplicate system/category keys) */}
        {productFields.filter(
          (f) => !f.isSystem && f.visible !== false && !['category', 'subCategory', 'subcategory'].includes(String(f.key || '')),
        ).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>More details</Text>
            {productFields
              .filter(
                (f) =>
                  !f.isSystem &&
                  f.visible !== false &&
                  !['category', 'subCategory', 'subcategory'].includes(String(f.key || '')),
              )
              .map((field) => (
                <CustomField
                  key={field.key}
                  field={{
                    ...field,
                    label: field.required ? field.label : `${field.label} (Optional)`,
                  }}
                  value={form.customFields[field.key]}
                  onChange={(v) => setCustom(field.key, v)}
                />
              ))}
          </>
        )}

        {/* Pricing */}
        <Text style={styles.sectionTitle}>Pricing</Text>
        {canConfigurePricing ? (
        <View style={{ marginBottom: spacing[3] }}>
          <Text style={{ fontSize: typography.size.sm, fontWeight: '600', color: colors.gray[700], marginBottom: 6 }}>
            Product Pricing Model (Optional)
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[
              { value: 'INHERIT_BUSINESS', label: 'Use Business Default' },
              { value: 'FIXED', label: 'Fixed Price' },
              { value: 'NEGOTIABLE', label: 'Negotiable' },
              { value: 'MULTI_LIST', label: 'Price Lists' },
              { value: 'QUANTITY_TIERED', label: 'Quantity Tiers' },
              { value: 'HYBRID', label: 'Hybrid' },
            ].map((opt) => {
              const active = (form.pricingMode || 'INHERIT_BUSINESS') === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => set('pricingMode', opt.value)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? (colors.primarySoft || '#EEF2FF') : colors.white,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: active ? '700' : '500', color: active ? colors.primary : colors.gray[700] }}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        ) : (
          <TouchableOpacity
            onPress={() =>
              showUpgrade({
                code: 'FEATURE_NOT_INCLUDED',
                feature: 'customPricing',
                featureLabel: 'Universal Pricing Engine',
                currentPlan: planCode || 'FREE',
                requiredPlan: 'PRO',
                message: 'Configure advanced pricing models (negotiable, price lists, quantity tiers) with the Professional plan.',
              })
            }
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 12,
              marginBottom: spacing[3],
              borderRadius: radius.md,
              backgroundColor: '#FFFBEB',
              borderWidth: 1,
              borderColor: '#FDE68A',
            }}
          >
            <Crown size={18} color="#D97706" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#92400E' }}>
                Advanced Pricing Models · Pro Feature
              </Text>
              <Text style={{ fontSize: 11, color: '#B45309' }}>
                Tap to upgrade to Professional to unlock product-level pricing rules.
              </Text>
            </View>
          </TouchableOpacity>
        )}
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
    </ScreenPermissionGuard>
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