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
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import Input from '../../../../components/ui/Input';
import CategoryPicker from '../../../../components/ui/CategoryPicker';
import ProductStudioSection from '../../../../components/ProductStudioSection';
import BarcodePreview from '../../../../components/barcode/BarcodePreview';
import PrintLabelModal from '../../../../components/barcode/PrintLabelModal';
import { Modal } from 'react-native';
import { Printer, CheckCircle2, Eye } from 'lucide-react-native';
import { UsageLimitIndicator } from '../../../../components/subscription';
import { useSubscription } from '../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../stores/upgradePromptStore';
import { getUserFriendlyErrorMessage, isUpgradeHandled } from '../../../../utils/errorNormalizer';
import { Crown } from 'lucide-react-native';
import api from '../../../../services/api';

export default function NewProductScreen() {
  const router = useRouter();
  const { hasFeature, planCode } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);
  const canConfigurePricing = hasFeature('customPricing');
  const canConfigureBarcode = hasFeature('barcodeConfiguration');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productFields, setProductFields] = useState([]);
  const [pricingFields, setPricingFields] = useState([]);
  const [form, setForm] = useState({ customFields: {}, customPricing: {} });
  const [createdProduct, setCreatedProduct] = useState(null);
  const [showPrintLabel, setShowPrintLabel] = useState(false);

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

  const safeGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(stacks)/products');
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        category: form.category,
        subCategory: form.subCategory?.trim() || '',
        description: form.description,
        unitPrice: Number(form.customPricing.unitPrice || 0),
        costPrice: Number(form.customPricing.costPrice || 0),
        taxRate: Number(form.customPricing.taxRate || 0),
        customFields: form.customFields,
        customPricing: form.customPricing,
        pricingMode: canConfigurePricing ? (form.pricingMode || 'INHERIT_BUSINESS') : 'INHERIT_BUSINESS',
        initialQuantity: Number(form.initialQuantity || 0),
        imageUrl: form.imageUrl || undefined,
        originalImageUrl: form.originalImageUrl || undefined,
        enhancedImageUrl: form.enhancedImageUrl || undefined,
        activeImageVersion: form.activeImageVersion || undefined,
        enhancementStyle: form.enhancementStyle || undefined,
        lastJobId: form.lastJobId || undefined,
      };
      const res = await api.post('/products', payload);
      const created = res.data?.data?.product || res.data?.data || null;
      if (created?._id && canConfigureBarcode) {
        setCreatedProduct(created);
      } else {
        Alert.alert('Success', 'Product created successfully', [
          { text: 'OK', onPress: safeGoBack },
        ]);
      }
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        Alert.alert('Unable to Create Product', getUserFriendlyErrorMessage(err, 'Could not create product. Please check your details and try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.PRODUCT_CREATE]}
      title="Permission Restricted"
      message="Your current role does not have permission to create new products. Contact your business administrator for assistance."
    >
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="New Product" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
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
          placeholder="e.g. Smart TVs, Soft Drinks"
        />
        <Input
          label="Description (Optional)"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          placeholder="Optional description"
          multiline
          numberOfLines={3}
        />

        {/* Custom fields — dynamically rendered (explicitly excludes duplicate system/category keys) */}
        {productFields.filter(
          (f) => !f.isSystem && !['category', 'subCategory', 'subcategory'].includes(String(f.key || '')),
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

        {/* Pricing fields */}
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
                Tap to upgrade to Professional for wholesale price lists, quantity tiers & negotiation.
              </Text>
            </View>
          </TouchableOpacity>
        )}
        {pricingFields
          .filter((f) => f.visible !== false)
          .map((field) => (
            <CustomField
              key={field.key}
              field={{
                ...field,
                label: field.required ? field.label : `${field.label} (Optional)`,
              }}
              value={form.customPricing[field.key]}
              onChange={(v) => setPricing(field.key, v)}
              forceNumeric
            />
          ))}

        <Text style={styles.sectionTitle}>Stock</Text>
        <Input
          label="Initial Quantity (Optional)"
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

      <Modal
        visible={Boolean(createdProduct) && !showPrintLabel}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setCreatedProduct(null);
          safeGoBack();
        }}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.58)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={24} color="#059669" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }}>Product Created!</Text>
                <Text style={{ fontSize: 12.5, color: '#64748B' }}>
                  Unique barcode automatically generated and ready to scan or print.
                </Text>
              </View>
            </View>

            {createdProduct && (
              <BarcodePreview
                value={createdProduct.barcode || createdProduct.sku}
                productName={createdProduct.name}
                sku={createdProduct.sku}
              />
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: colors.primary,
                }}
                onPress={() => setShowPrintLabel(true)}
              >
                <Printer size={16} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 }}>Print Barcode</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: '#F1F5F9',
                }}
                onPress={() => {
                  const pid = createdProduct?._id;
                  setCreatedProduct(null);
                  if (pid) router.replace(`/products/${pid}`);
                  else safeGoBack();
                }}
              >
                <Eye size={16} color="#0F172A" />
                <Text style={{ color: '#0F172A', fontWeight: '700', fontSize: 13.5 }}>View Product</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PrintLabelModal
        visible={showPrintLabel}
        product={createdProduct}
        onClose={() => {
          setShowPrintLabel(false);
          setCreatedProduct(null);
          safeGoBack();
        }}
      />
    </Screen>
    </ScreenPermissionGuard>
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