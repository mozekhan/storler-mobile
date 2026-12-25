import React, { useEffect, useState, useCallback } from 'react';
import StorlerLoader from '../../../../../components/ui/StorlerLoader';
import { ScreenPermissionGuard } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Switch,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sliders,
} from 'lucide-react-native';
import PricingService from '../../../../../services/pricingService';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { colors, spacing, typography, radius } from '../../../../../constants/tokens';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';

const PRICING_MODES = ['INHERIT_BUSINESS', 'FIXED', 'NEGOTIABLE', 'MULTI_LIST', 'TIERED', 'HYBRID'];
const NEG_MODES = ['INHERIT', 'DISABLED', 'CONTROLLED', 'FLEXIBLE_WITH_APPROVAL'];

export default function ProductPricingScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[
        Permissions.PRICING_READ,
        Permissions.PRICING_UPDATE,
        Permissions.PRICING_CREATE,
        Permissions.PRICING_MANAGE_SETTINGS,
      ]}
      title="Pricing Access Restricted"
      message="Your current role does not have permission to access product pricing configuration. Contact your business administrator for assistance."
    >
      <ProductPricingScreenContent />
    </ScreenPermissionGuard>
  );
}

function ProductPricingScreenContent() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { currency } = useCurrency();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [product, setProduct] = useState(null);
  const [profile, setProfile] = useState(null);
  const [prices, setPrices] = useState([]);
  const [priceLists, setPriceLists] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await PricingService.getProductPricing(id);
      setProduct(d.product);
      setProfile(d.profile);
      setPriceLists(d.priceLists || []);
      setPrices(
        (d.prices || []).map((p) => ({
          priceListId: p.priceListId?._id || p.priceListId || '',
          unitCode: p.unitCode || 'BASE',
          unitPrice: String(p.unitPrice ?? 0),
          minPrice: p.minPrice != null ? String(p.minPrice) : '',
          quantityTiers: p.quantityTiers || [],
        })),
      );
      if ((d.prices?.length || 0) > 0 || (d.profile?.sellingUnits?.length || 0) > 0) {
        setAdvanced(true);
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load product pricing');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await PricingService.saveProductPricing(id, {
        ...profile,
        standardPrice: Number(profile.standardPrice || 0),
        minSellingPrice:
          profile.minSellingPrice === '' || profile.minSellingPrice == null
            ? null
            : Number(profile.minSellingPrice),
        prices: prices
          .filter((p) => p.priceListId || (p.quantityTiers && p.quantityTiers.length > 0))
          .map((p) => ({
            ...p,
            priceListId: p.priceListId || null,
            unitPrice: Number(p.unitPrice || 0),
            minPrice: p.minPrice === '' ? null : Number(p.minPrice),
            quantityTiers: (p.quantityTiers || []).map((t) => ({
              minQty: Number(t.minQty || 1),
              maxQty: t.maxQty === '' || t.maxQty == null ? null : Number(t.maxQty),
              unitPrice: t.unitPrice === '' || t.unitPrice == null ? null : Number(t.unitPrice),
            })),
          })),
        replaceAllPrices: true,
      });
      const { usePricingStore } = require('../../../../../stores/pricingStore');
      await usePricingStore.getState().invalidate();
      Alert.alert('Saved', 'Product pricing configuration updated and synced.');
      router.back();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save pricing');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return (
      <View style={styles.center}>
        <StorlerLoader />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.gray[800]} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            Pricing: {product?.name || 'Product'}
          </Text>
          <Text style={styles.sub}>SKU: {product?.sku || 'N/A'}</Text>
        </View>
        <TouchableOpacity onPress={() => setAdvanced((v) => !v)} style={styles.modeBtn}>
          {advanced ? <ChevronUp size={15} color={colors.primary} /> : <ChevronDown size={15} color={colors.primary} />}
          <Text style={styles.modeBtnText}>{advanced ? 'Simple' : 'Advanced'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Simple Mode */}
        <Card style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Sliders size={16} color={colors.primary} />
            <Text style={styles.sectionTitle}>Core Pricing</Text>
          </View>

          <Text style={styles.label}>Pricing Mode</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {PRICING_MODES.map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.chip, profile.pricingMode === m && styles.chipActive]}
                onPress={() => setProfile({ ...profile, pricingMode: m })}
              >
                <Text style={[styles.chipText, profile.pricingMode === m && styles.chipTextActive]}>
                  {m.replace(/_/g, ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Standard Selling Price ({currency})</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={String(profile.standardPrice ?? '')}
            onChangeText={(v) => setProfile({ ...profile, standardPrice: v })}
          />

          <Text style={styles.label}>Minimum Permitted Price ({currency}, optional)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            placeholder="Floor price"
            value={profile.minSellingPrice != null ? String(profile.minSellingPrice) : ''}
            onChangeText={(v) => setProfile({ ...profile, minSellingPrice: v })}
          />

          <Text style={styles.label}>Negotiation Override</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {NEG_MODES.map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.chip, profile.negotiationModeOverride === m && styles.chipActive]}
                onPress={() => setProfile({ ...profile, negotiationModeOverride: m })}
              >
                <Text style={[styles.chipText, profile.negotiationModeOverride === m && styles.chipTextActive]}>
                  {m.replace(/_/g, ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Card>

        {/* Advanced Mode */}
        {advanced && (
          <>
            {/* Price Lists */}
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Price Lists & Quantity Tiers</Text>
                <TouchableOpacity
                  onPress={() =>
                    setPrices([
                      ...prices,
                      {
                        priceListId: priceLists[0]?._id || '',
                        unitCode: 'BASE',
                        unitPrice: String(profile.standardPrice || 0),
                        minPrice: '',
                        quantityTiers: [],
                      },
                    ])
                  }
                  style={styles.addLink}
                >
                  <Plus size={14} color={colors.primary} />
                  <Text style={styles.addLinkText}>Add List</Text>
                </TouchableOpacity>
              </View>

              {prices.map((entry, idx) => (
                <View key={idx} style={styles.subBox}>
                  <View style={styles.rowBetween}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {priceLists.map((pl) => (
                        <TouchableOpacity
                          key={pl._id}
                          style={[styles.chip, entry.priceListId === pl._id && styles.chipActive]}
                          onPress={() => {
                            const next = [...prices];
                            next[idx] = { ...entry, priceListId: pl._id };
                            setPrices(next);
                          }}
                        >
                          <Text style={[styles.chipText, entry.priceListId === pl._id && styles.chipTextActive]}>
                            {pl.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <TouchableOpacity onPress={() => setPrices(prices.filter((_, i) => i !== idx))}>
                      <Trash2 size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.twoCol}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Unit Code</Text>
                      <TextInput
                        style={styles.input}
                        value={entry.unitCode}
                        onChangeText={(v) => {
                          const next = [...prices];
                          next[idx] = { ...entry, unitCode: v.toUpperCase() };
                          setPrices(next);
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>List Price ({currency})</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={entry.unitPrice}
                        onChangeText={(v) => {
                          const next = [...prices];
                          next[idx] = { ...entry, unitPrice: v };
                          setPrices(next);
                        }}
                      />
                    </View>
                  </View>

                  {/* Quantity Tiers Editor */}
                  <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.label, { marginBottom: 0 }]}>Quantity Tiers</Text>
                      <TouchableOpacity
                        onPress={() => {
                          const next = [...prices];
                          const tiers = Array.isArray(entry.quantityTiers) ? [...entry.quantityTiers] : [];
                          tiers.push({ minQty: '5', maxQty: '', unitPrice: entry.unitPrice || '' });
                          next[idx] = { ...entry, quantityTiers: tiers };
                          setPrices(next);
                        }}
                        style={styles.addLink}
                      >
                        <Plus size={12} color={colors.primary} />
                        <Text style={styles.addLinkText}>Add Tier</Text>
                      </TouchableOpacity>
                    </View>
                    {(entry.quantityTiers || []).map((tier, ti) => (
                      <View key={ti} style={[styles.twoCol, { marginTop: 6, alignItems: 'center' }]}>
                        <TextInput
                          style={[styles.input, { flex: 1, marginBottom: 0 }]}
                          keyboardType="numeric"
                          placeholder="Min Qty"
                          value={String(tier.minQty ?? '')}
                          onChangeText={(v) => {
                            const next = [...prices];
                            const tiers = [...(entry.quantityTiers || [])];
                            tiers[ti] = { ...tier, minQty: v };
                            next[idx] = { ...entry, quantityTiers: tiers };
                            setPrices(next);
                          }}
                        />
                        <TextInput
                          style={[styles.input, { flex: 1, marginBottom: 0 }]}
                          keyboardType="numeric"
                          placeholder="Max (opt)"
                          value={tier.maxQty == null ? '' : String(tier.maxQty)}
                          onChangeText={(v) => {
                            const next = [...prices];
                            const tiers = [...(entry.quantityTiers || [])];
                            tiers[ti] = { ...tier, maxQty: v };
                            next[idx] = { ...entry, quantityTiers: tiers };
                            setPrices(next);
                          }}
                        />
                        <TextInput
                          style={[styles.input, { flex: 1.2, marginBottom: 0 }]}
                          keyboardType="numeric"
                          placeholder={`Price (${currency})`}
                          value={tier.unitPrice == null ? '' : String(tier.unitPrice)}
                          onChangeText={(v) => {
                            const next = [...prices];
                            const tiers = [...(entry.quantityTiers || [])];
                            tiers[ti] = { ...tier, unitPrice: v };
                            next[idx] = { ...entry, quantityTiers: tiers };
                            setPrices(next);
                          }}
                        />
                        <TouchableOpacity
                          onPress={() => {
                            const next = [...prices];
                            next[idx] = {
                              ...entry,
                              quantityTiers: (entry.quantityTiers || []).filter((_, i) => i !== ti),
                            };
                            setPrices(next);
                          }}
                        >
                          <Trash2 size={15} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </Card>

            {/* Alternative Selling Units */}
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Alternative Selling Units</Text>
                <TouchableOpacity
                  onPress={() =>
                    setProfile({
                      ...profile,
                      sellingUnits: [
                        ...(profile.sellingUnits || []),
                        {
                          code: 'PACK',
                          name: 'Pack',
                          conversionFactor: 6,
                          standardPrice: Number(profile.standardPrice || 0) * 6,
                          isActive: true,
                        },
                      ],
                    })
                  }
                  style={styles.addLink}
                >
                  <Plus size={14} color={colors.primary} />
                  <Text style={styles.addLinkText}>Add Unit</Text>
                </TouchableOpacity>
              </View>

              {(profile.sellingUnits || []).map((u, ui) => (
                <View key={ui} style={styles.subBox}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontWeight: '700', color: colors.gray[800] }}>{u.name || u.code}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        setProfile({
                          ...profile,
                          sellingUnits: profile.sellingUnits.filter((_, i) => i !== ui),
                        })
                      }
                    >
                      <Trash2 size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.twoCol}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Code</Text>
                      <TextInput
                        style={styles.input}
                        value={u.code}
                        onChangeText={(v) => {
                          const next = [...profile.sellingUnits];
                          next[ui] = { ...u, code: v.toUpperCase() };
                          setProfile({ ...profile, sellingUnits: next });
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Name</Text>
                      <TextInput
                        style={styles.input}
                        value={u.name}
                        onChangeText={(v) => {
                          const next = [...profile.sellingUnits];
                          next[ui] = { ...u, name: v };
                          setProfile({ ...profile, sellingUnits: next });
                        }}
                      />
                    </View>
                  </View>
                  <View style={styles.twoCol}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Base Units / Qty</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={String(u.conversionFactor)}
                        onChangeText={(v) => {
                          const next = [...profile.sellingUnits];
                          next[ui] = { ...u, conversionFactor: Number(v) || 1 };
                          setProfile({ ...profile, sellingUnits: next });
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Unit Price ({currency})</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={String(u.standardPrice)}
                        onChangeText={(v) => {
                          const next = [...profile.sellingUnits];
                          next[ui] = { ...u, standardPrice: Number(v) || 0 };
                          setProfile({ ...profile, sellingUnits: next });
                        }}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </Card>

            {/* Promotional Price */}
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Promotional Price</Text>
                <Switch
                  value={Boolean(profile.promotionalPrice?.isActive)}
                  onValueChange={(v) =>
                    setProfile({
                      ...profile,
                      promotionalPrice: { ...(profile.promotionalPrice || {}), isActive: v },
                    })
                  }
                />
              </View>
              {profile.promotionalPrice?.isActive && (
                <>
                  <Text style={styles.label}>Promo Price ({currency})</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={profile.promotionalPrice?.price != null ? String(profile.promotionalPrice.price) : ''}
                    onChangeText={(v) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, price: Number(v) || 0 },
                      })
                    }
                  />
                  <Text style={styles.label}>Promo Label</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Weekend Promo"
                    value={profile.promotionalPrice?.label || ''}
                    onChangeText={(v) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, label: v },
                      })
                    }
                  />
                </>
              )}
            </Card>
          </>
        )}

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={handleSave}
          icon={<Save size={18} color={colors.white} />}
        >
          Save Product Pricing
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[12] || 48,
    paddingBottom: spacing[3],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 6 },
  title: { fontSize: typography.size.base, fontWeight: '700', color: colors.gray[900] },
  sub: { fontSize: typography.size.xs, color: colors.gray[500] },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  modeBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  content: { padding: spacing[4], gap: spacing[3], paddingBottom: 40 },
  card: { padding: spacing[4] },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.gray[900] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', color: colors.gray[600], marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full || 999,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '600', color: colors.gray[700] },
  chipTextActive: { color: colors.white },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addLinkText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  subBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
    backgroundColor: colors.gray[50],
  },
  twoCol: { flexDirection: 'row', gap: 8, marginTop: 6 },
});
