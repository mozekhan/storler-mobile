// app/(app)/(stacks)/subscription/plans.jsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Minus,
  Crown,
  RotateCcw,
  Layers,
  LayoutGrid,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import { usePurchase } from '../../../../hooks/usePurchase';
import SubscriptionService from '../../../../services/subscriptionService';
import { colors, spacing, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { FriendlyErrorState } from '../../../../components/ui/ErrorStates';
import useUIStore from '../../../../stores/uiStore';

// Canonical feature keys aligned 1:1 with backend FEATURE_METADATA (never renders MongoDB metadata)
const CANONICAL_FEATURES = [
  { key: 'multiStore', label: 'Multi-Store Operations' },
  { key: 'warehouseManagement', label: 'Warehouse & Stock Release' },
  { key: 'advancedReports', label: 'Advanced Reports & BI' },
  { key: 'customPricing', label: 'Universal Pricing Engine' },
  { key: 'customProductFields', label: 'Custom Product Fields' },
  { key: 'aiProductStudio', label: 'AI Product Photo Studio' },
  { key: 'enterpriseDashboard', label: 'Enterprise Web Portal' },
  { key: 'productCatalogue', label: 'Branded Product Catalogues' },
  { key: 'cataloguePdfExport', label: 'Catalogue PDF Export' },
  { key: 'quotationManagement', label: 'Quotation Management' },
  { key: 'quotationPdfExport', label: 'Quotation PDF Export' },
  { key: 'customDocumentTemplates', label: 'Document Design Studio' },
  { key: 'apiAccess', label: 'API Access' },
];

// Core platform capabilities included on starter tiers so Free/Basic cards communicate value clearly
const CORE_INCLUDED_BY_TIER = {
  FREE: [
    'Mobile POS & Sales Checkout',
    'Inventory & Stock Tracking',
    'Digital & Thermal Receipts',
    '30-Day Transaction History',
  ],
  BASIC: [
    'Everything in Free Plan',
    'Unlimited Customers & Categories',
    'Unlimited Transaction History',
    '1 Dedicated Warehouse Location',
  ],
};

const COMPARE_LIMIT_ROWS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff Members' },
  { key: 'customers', label: 'Customers' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'transactionDays', label: 'Sales History', suffix: ' days' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Photos / Month' },
  { key: 'cataloguesPerMonth', label: 'Catalogues / Month' },
  { key: 'quotationsPerMonth', label: 'Quotations / Month' },
];

const CARD_LIMIT_ITEMS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Photos/mo' },
];

const SHORT_PLAN_TITLES = {
  FREE: 'Free',
  BASIC: 'Basic',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
};

function formatLimit(val, suffix = '') {
  if (val === -1) return 'Unlimited';
  if (val === 0 || val == null) return '—';
  return `${Number(val).toLocaleString()}${suffix}`;
}

function getFeatureLabel(key, catalog) {
  if (catalog?.features?.[key]?.label) return catalog.features[key].label;
  const found = CANONICAL_FEATURES.find((f) => f.key === key);
  return found ? found.label : key;
}

function getShortPlanTitle(planObj) {
  const code = String(planObj?.code || '').toUpperCase();
  return SHORT_PLAN_TITLES[code] || planObj?.name || code;
}

export default function PlansScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const highlightCode = params?.highlight ? String(params.highlight).toUpperCase() : null;
  const returnTo = params?.returnTo ? String(params.returnTo) : null;

  const {
    plan: currentPlan,
    plans: storePlans,
    catalog,
    refresh: refreshSubscription,
  } = useSubscription();
  const {
    loading,
    error,
    plans: purchasePlans,
    products,
    packages,
    loadProducts,
    purchase,
    restore,
  } = usePurchase();
  const showToast = useUIStore((s) => s.showToast);

  const [purchasing, setPurchasing] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [compareMode, setCompareMode] = useState(params?.compare === '1');

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const plans = (purchasePlans?.length > 0 ? purchasePlans : storePlans || [])
    .slice()
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadProducts(), refreshSubscription()]);
    } finally {
      setRefreshing(false);
    }
  };

  const findPackage = (planCode) =>
    (packages || []).find((p) =>
      String(p?.product?.identifier || '')
        .toLowerCase()
        .includes(String(planCode || '').toLowerCase()),
    );

  const handleSwitchToFree = () => {
    Alert.alert(
      'Switch to Free Plan?',
      'All of your existing stores, products, staff, customers, and sales records will remain safely preserved. Free plan limits (1 store, 30 products, 1 staff) will apply when creating new items, and Pro/Enterprise features will lock until you upgrade again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch to Free',
          style: 'destructive',
          onPress: async () => {
            setPurchasing('FREE');
            try {
              await SubscriptionService.switchToFreePlan();
              await refreshSubscription();
              showToast?.({
                type: 'success',
                message: 'Switched to Free plan. All existing data is preserved.',
              });
              if (returnTo) {
                router.replace(returnTo);
              } else {
                router.back();
              }
            } catch (err) {
              Alert.alert(
                'Unable to Switch Plan',
                err?.response?.data?.message ||
                  'Could not switch to the Free plan right now. Please try again.',
              );
            } finally {
              setPurchasing(null);
            }
          },
        },
      ],
    );
  };

  const handlePurchase = async (planObj) => {
    const planCode = planObj.code;
    if (planCode === currentPlan?.code) return;
    if (String(planCode).toUpperCase() === 'FREE') {
      handleSwitchToFree();
      return;
    }
    const pkg = findPackage(planCode);
    if (!pkg) {
      Alert.alert(
        'Store Billing Unavailable',
        `In-app checkout for ${planObj.name || planCode} is not configured on this build yet. Please update from Google Play / App Store or contact Storler support for immediate activation.`,
      );
      return;
    }
    setPurchasing(planCode);
    try {
      const result = await purchase(pkg.identifier);
      if (result.success) {
        await refreshSubscription();
        showToast?.({ type: 'success', message: `Upgraded to ${planObj.name || planCode}!` });
        if (returnTo) {
          router.replace(returnTo);
        } else {
          router.back();
        }
      } else if (!result.cancelled) {
        Alert.alert(
          'Payment Not Confirmed',
          result.error ||
            'We couldn’t confirm your payment. Your subscription has not been changed yet — you can safely retry.',
        );
      }
    } finally {
      setPurchasing(null);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const res = await restore();
      if (res.success) {
        await refreshSubscription();
        showToast?.({ type: 'success', message: 'Purchases restored and subscription synced.' });
      } else {
        Alert.alert('Restore Purchases', res.error || 'No previous active purchases were found.');
      }
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Screen
      header={
        <ScreenHeader
          title="Plans & Pricing"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() => setCompareMode((v) => !v)}
              style={styles.compareToggle}
              activeOpacity={0.8}
            >
              {compareMode ? (
                <LayoutGrid size={14} color="#5B4FE9" />
              ) : (
                <Layers size={14} color="#5B4FE9" />
              )}
              <Text style={styles.compareToggleText}>
                {compareMode ? 'Cards' : 'Compare'}
              </Text>
            </TouchableOpacity>
          }
        />
      }
    >
      {loading && plans.length === 0 ? (
        <StorlerLoader message="Loading subscription plans…" />
      ) : error && plans.length === 0 ? (
        <FriendlyErrorState
          title="Couldn’t Load Plans"
          message="We couldn’t fetch subscription plans right now. Check your connection and try again."
          onRetry={handleRefresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Segmented View Switcher */}
          <View style={styles.segmentWrap}>
            <TouchableOpacity
              style={[styles.segmentBtn, !compareMode && styles.segmentBtnActive]}
              onPress={() => setCompareMode(false)}
              activeOpacity={0.85}
            >
              <LayoutGrid size={14} color={!compareMode ? '#FFFFFF' : colors.gray[600]} />
              <Text style={[styles.segmentText, !compareMode && styles.segmentTextActive]}>
                Plan Cards
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, compareMode && styles.segmentBtnActive]}
              onPress={() => setCompareMode(true)}
              activeOpacity={0.85}
            >
              <Layers size={14} color={compareMode ? '#FFFFFF' : colors.gray[600]} />
              <Text style={[styles.segmentText, compareMode && styles.segmentTextActive]}>
                Compare Plans
              </Text>
            </TouchableOpacity>
          </View>

          {compareMode && plans.length > 0 ? (
            <View style={styles.compareCard}>
              <View style={styles.compareHeaderBox}>
                <Text style={styles.compareTitle}>Side-by-Side Comparison</Text>
                <Text style={styles.compareSubtitle}>
                  Swipe horizontally to compare limits and included features across every plan.
                </Text>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View>
                  {/* Sticky-style Column Header */}
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <View style={styles.cellLabelWrap}>
                      <Text style={styles.headerLabelText}>Plan Details</Text>
                    </View>
                    {plans.map((p) => {
                      const isCurr = p.code === currentPlan?.code;
                      const isRec = highlightCode ? p.code === highlightCode : p.code === 'PRO';
                      return (
                        <View
                          key={p.code}
                          style={[
                            styles.cellCol,
                            isCurr && styles.colCurrentHeader,
                            !isCurr && isRec && styles.colRecHeader,
                          ]}
                        >
                          <Text
                            style={[
                              styles.headerPlanTitle,
                              isCurr && { color: '#5B4FE9' },
                              !isCurr && isRec && { color: '#047857' },
                            ]}
                          >
                            {getShortPlanTitle(p)}
                          </Text>
                          {isCurr ? (
                            <Text style={styles.colTagCurrent}>Current</Text>
                          ) : isRec ? (
                            <Text style={styles.colTagRec}>Popular</Text>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>

                  {/* Pricing Row */}
                  <View style={[styles.tableRow, styles.priceCompareRow]}>
                    <View style={styles.cellLabelWrap}>
                      <Text style={styles.cellLabelBold}>Monthly Price</Text>
                    </View>
                    {plans.map((p) => {
                      const priceNum = Number(p.priceNGN ?? 0);
                      return (
                        <View key={p.code} style={styles.cellCol}>
                          <Text style={styles.comparePriceVal}>
                            {priceNum === 0 ? 'Free' : `₦${priceNum.toLocaleString()}`}
                          </Text>
                          {Number(p.trialDays) > 0 && (
                            <Text style={styles.compareTrialText}>{p.trialDays}d trial</Text>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  {/* Section: Limits & Capacity */}
                  <View style={styles.tableSectionBar}>
                    <Text style={styles.tableSectionText}>LIMITS & CAPACITY</Text>
                  </View>

                  {COMPARE_LIMIT_ROWS.map((row, idx) => (
                    <View
                      key={row.key}
                      style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                    >
                      <View style={styles.cellLabelWrap}>
                        <Text style={styles.cellLabel}>{row.label}</Text>
                      </View>
                      {plans.map((p) => {
                        const raw = p.limits?.[row.key];
                        const formatted = formatLimit(raw, row.suffix || '');
                        const isUnlimited = raw === -1;
                        return (
                          <View key={p.code} style={styles.cellCol}>
                            <Text
                              style={[
                                styles.cellValText,
                                isUnlimited && styles.cellUnlimitedText,
                                formatted === '—' && styles.cellMutedText,
                              ]}
                            >
                              {formatted}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  ))}

                  {/* Section: Included Features */}
                  <View style={styles.tableSectionBar}>
                    <Text style={styles.tableSectionText}>FEATURES & CAPABILITIES</Text>
                  </View>

                  {CANONICAL_FEATURES.map((feat, idx) => (
                    <View
                      key={feat.key}
                      style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                    >
                      <View style={styles.cellLabelWrap}>
                        <Text style={styles.cellLabel}>
                          {getFeatureLabel(feat.key, catalog)}
                        </Text>
                      </View>
                      {plans.map((p) => {
                        const enabled = p.features?.[feat.key] === true;
                        return (
                          <View key={p.code} style={styles.cellCol}>
                            {enabled ? (
                              <View style={styles.checkBadge}>
                                <Check size={13} color="#059669" strokeWidth={2.8} />
                              </View>
                            ) : (
                              <Minus size={14} color={colors.gray[300]} />
                            )}
                          </View>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : (
            plans.map((p) => {
              const code = String(p.code || '').toUpperCase();
              const isCurrent = code === currentPlan?.code;
              const isHighlighted = highlightCode
                ? code === highlightCode
                : Boolean(p.isHighlighted || code === 'PRO');
              const isEnterprise = code === 'ENTERPRISE';
              const matchedPkg = findPackage(code);
              const storeProduct = matchedPkg ? products?.[matchedPkg.product?.identifier] : null;
              const priceNum = Number(p.priceNGN ?? 0);
              const intervalLabel =
                String(p.interval || 'MONTHLY').toUpperCase() === 'YEARLY' ? 'year' : 'month';

              // Strictly canonical enabled features only
              const enabledFeatures = CANONICAL_FEATURES.filter(
                (f) => p.features?.[f.key] === true,
              );
              const coreHighlights = CORE_INCLUDED_BY_TIER[code] || [];

              // Relevant limit chips for this plan
              const limitChips = CARD_LIMIT_ITEMS.filter((item) => {
                if (item.key === 'aiEnhancementsPerMonth') {
                  return Number(p.limits?.[item.key] ?? 0) !== 0;
                }
                if (item.key === 'warehouses') {
                  return Number(p.limits?.[item.key] ?? 0) !== 0;
                }
                return true;
              });

              return (
                <View
                  key={code}
                  style={[
                    styles.planCard,
                    isHighlighted && !isCurrent && styles.planCardHighlighted,
                    isCurrent && styles.planCardCurrent,
                    isEnterprise && !isCurrent && styles.planCardEnterprise,
                  ]}
                >
                  {/* Top Badges Row */}
                  <View style={styles.headerRow}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.badgeStrip}>
                        <View
                          style={[
                            styles.tierPill,
                            isEnterprise && styles.tierPillEnterprise,
                            isHighlighted && !isEnterprise && styles.tierPillPro,
                          ]}
                        >
                          {isEnterprise && <Crown size={11} color="#B45309" />}
                          <Text
                            style={[
                              styles.tierPillText,
                              isEnterprise && styles.tierPillTextEnterprise,
                              isHighlighted && !isEnterprise && styles.tierPillTextPro,
                            ]}
                          >
                            {getShortPlanTitle(p).toUpperCase()}
                          </Text>
                        </View>

                        {isHighlighted && !isCurrent && (
                          <View style={styles.recommendedPill}>
                            <Sparkles size={10} color="#065F46" />
                            <Text style={styles.recommendedPillText}>Most Popular</Text>
                          </View>
                        )}

                        {Number(p.trialDays) > 0 && !isCurrent && (
                          <View style={styles.trialPill}>
                            <Clock size={10} color="#5B4FE9" />
                            <Text style={styles.trialPillText}>{p.trialDays}-day free trial</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.planName}>{p.name || getShortPlanTitle(p)}</Text>
                    </View>

                    {isCurrent && (
                      <View style={styles.currentBadge}>
                        <CheckCircle2 size={12} color="#5B4FE9" />
                        <Text style={styles.currentBadgeText}>Active</Text>
                      </View>
                    )}
                  </View>

                  {/* Price Row */}
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>
                      {storeProduct?.priceString ||
                        (priceNum === 0 ? 'Free' : `₦${priceNum.toLocaleString()}`)}
                    </Text>
                    {priceNum > 0 && <Text style={styles.interval}>/ {intervalLabel}</Text>}
                  </View>

                  {p.description ? <Text style={styles.description}>{p.description}</Text> : null}

                  {/* Limits Grid */}
                  <View style={styles.limitsSection}>
                    <Text style={styles.subSectionLabel}>PLAN LIMITS</Text>
                    <View style={styles.limitsGrid}>
                      {limitChips.map((r) => {
                        const raw = p.limits?.[r.key];
                        const isUnlimited = raw === -1;
                        return (
                          <View key={r.key} style={styles.limitChip}>
                            <Text
                              style={[
                                styles.limitChipVal,
                                isUnlimited && { color: '#059669' },
                              ]}
                            >
                              {formatLimit(raw)}
                            </Text>
                            <Text style={styles.limitChipLbl}>{r.label}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  {/* Included Features */}
                  <View style={styles.featuresSection}>
                    <Text style={styles.subSectionLabel}>INCLUDED FEATURES</Text>
                    <View style={styles.features}>
                      {coreHighlights.map((text, i) => (
                        <View key={`core-${i}`} style={styles.featureRow}>
                          <View style={styles.checkCircle}>
                            <Check size={12} color="#059669" strokeWidth={2.8} />
                          </View>
                          <Text style={styles.featureText}>{text}</Text>
                        </View>
                      ))}

                      {enabledFeatures.map((feat) => (
                        <View key={feat.key} style={styles.featureRow}>
                          <View style={styles.checkCircle}>
                            <Check size={12} color="#059669" strokeWidth={2.8} />
                          </View>
                          <Text style={styles.featureText}>
                            {getFeatureLabel(feat.key, catalog)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Action CTA */}
                  {isCurrent ? (
                    <View style={styles.currentPlanFooter}>
                      <CheckCircle2 size={15} color="#5B4FE9" />
                      <Text style={styles.currentPlanFooterText}>Your Current Active Plan</Text>
                    </View>
                  ) : (
                    <Button
                      variant={isHighlighted || isEnterprise ? 'primary' : 'outline'}
                      fullWidth
                      loading={purchasing === code}
                      onPress={() => handlePurchase(p)}
                      style={{ marginTop: spacing[4] }}
                    >
                      {priceNum === 0
                        ? `Switch to ${getShortPlanTitle(p)}`
                        : `Upgrade to ${getShortPlanTitle(p)}`}
                    </Button>
                  )}
                </View>
              );
            })
          )}

          {/* Restore Purchases */}
          <TouchableOpacity
            style={styles.restoreBtn}
            onPress={handleRestore}
            disabled={restoring}
          >
            <RotateCcw size={14} color={colors.gray[600]} />
            <Text style={styles.restoreText}>
              {restoring ? 'Restoring Purchases…' : 'Restore Previous Purchases'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  compareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  compareToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5B4FE9',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.gray[100],
    borderRadius: radius.lg,
    padding: 4,
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  segmentBtnActive: {
    backgroundColor: '#5B4FE9',
    ...shadows.sm,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray[600],
  },
  segmentTextActive: {
    color: colors.white,
  },
  planCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  planCardHighlighted: {
    borderColor: '#10B981',
    borderWidth: 1.5,
  },
  planCardEnterprise: {
    borderColor: '#F59E0B',
    borderWidth: 1.5,
  },
  planCardCurrent: {
    borderColor: '#5B4FE9',
    borderWidth: 2,
    backgroundColor: '#FCFCFF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  badgeStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gray[100],
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierPillPro: {
    backgroundColor: '#ECFDF5',
  },
  tierPillEnterprise: {
    backgroundColor: '#FEF3C7',
  },
  tierPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.gray[700],
    letterSpacing: 0.6,
  },
  tierPillTextPro: { color: '#047857' },
  tierPillTextEnterprise: { color: '#B45309' },
  recommendedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  recommendedPillText: { fontSize: 10, fontWeight: '800', color: '#065F46' },
  trialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  trialPillText: { fontSize: 10, fontWeight: '700', color: '#5B4FE9' },
  planName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.gray[900],
    marginTop: 8,
  },
  currentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  currentBadgeText: { fontSize: 11, fontWeight: '800', color: '#5B4FE9' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  price: { fontSize: 30, fontWeight: '900', color: colors.gray[900], letterSpacing: -0.5 },
  interval: { fontSize: 13.5, fontWeight: '600', color: colors.gray[500], marginLeft: 5 },
  description: { fontSize: 13, color: colors.gray[600], marginTop: 6, lineHeight: 19 },
  limitsSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  subSectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.gray[400],
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  limitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  limitChip: {
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.gray[200],
    minWidth: '30%',
    flexGrow: 1,
  },
  limitChipVal: { fontSize: 13.5, fontWeight: '800', color: colors.gray[900] },
  limitChipLbl: { fontSize: 11, color: colors.gray[500], marginTop: 1 },
  featuresSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  features: { gap: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { fontSize: 13.5, color: colors.gray[800], fontWeight: '500', flex: 1 },
  currentPlanFooter: {
    marginTop: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    paddingVertical: 11,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  currentPlanFooterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  compareCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.gray[200],
    overflow: 'hidden',
    ...shadows.sm,
  },
  compareHeaderBox: {
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  compareTitle: { fontSize: 16, fontWeight: '800', color: colors.gray[900] },
  compareSubtitle: { fontSize: 12, color: colors.gray[500], marginTop: 3 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  tableRowAlt: {
    backgroundColor: '#FAFAFC',
  },
  tableHeader: {
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
    paddingVertical: 12,
  },
  priceCompareRow: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
  },
  tableSectionBar: {
    backgroundColor: '#EEF2FF',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  tableSectionText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#4338CA',
    letterSpacing: 0.8,
  },
  cellLabelWrap: {
    width: 150,
    paddingRight: 10,
  },
  headerLabelText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gray[700],
  },
  cellLabel: {
    fontSize: 12.5,
    color: colors.gray[700],
    fontWeight: '500',
  },
  cellLabelBold: {
    fontSize: 12.5,
    color: colors.gray[900],
    fontWeight: '700',
  },
  cellCol: {
    width: 92,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  colCurrentHeader: {
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    paddingVertical: 4,
  },
  colRecHeader: {
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    paddingVertical: 4,
  },
  headerPlanTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: colors.gray[900],
  },
  colTagCurrent: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#5B4FE9',
    marginTop: 1,
  },
  colTagRec: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#059669',
    marginTop: 1,
  },
  comparePriceVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  compareTrialText: {
    fontSize: 10,
    color: colors.gray[500],
    marginTop: 2,
  },
  cellValText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray[800],
    textAlign: 'center',
  },
  cellUnlimitedText: {
    color: '#059669',
    fontWeight: '800',
  },
  cellMutedText: {
    color: colors.gray[400],
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  restoreText: { fontSize: 13, fontWeight: '600', color: colors.gray[600] },
});
