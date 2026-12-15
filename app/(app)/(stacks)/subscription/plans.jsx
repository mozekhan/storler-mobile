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
import { Check, X, Crown, RotateCcw, Layers, Sparkles } from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import { usePurchase } from '../../../../hooks/usePurchase';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { FriendlyErrorState } from '../../../../components/ui/ErrorStates';
import useUIStore from '../../../../stores/uiStore';

const LIMIT_ROWS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff Members' },
  { key: 'customers', label: 'Customers' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Photos / Month' },
];

function formatLimit(val) {
  if (val === -1) return 'Unlimited';
  if (val === 0 || val == null) return '—';
  return String(val);
}

function formatFeatureLabel(key, catalog) {
  return (
    catalog?.features?.[key]?.label ||
    key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase())
      .trim()
  );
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

  const plans = purchasePlans?.length > 0 ? purchasePlans : storePlans || [];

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

  const handlePurchase = async (planObj) => {
    const planCode = planObj.code;
    if (planCode === currentPlan?.code) return;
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
            >
              <Layers size={14} color={colors.primary} />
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
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {compareMode && plans.length > 0 ? (
            <View style={styles.compareCard}>
              <Text style={styles.compareTitle}>Plan Comparison</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={[styles.cellLabel, styles.headerText]}>Limit / Feature</Text>
                    {plans.map((p) => (
                      <Text key={p.code} style={[styles.cellVal, styles.headerText]}>
                        {p.code}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.tableRow}>
                    <Text style={styles.cellLabel}>Monthly Price</Text>
                    {plans.map((p) => (
                      <Text key={p.code} style={[styles.cellVal, { fontWeight: '800', color: colors.primary }]}>
                        {Number(p.priceNGN ?? 0) === 0
                          ? 'Free'
                          : `₦${Number(p.priceNGN ?? 0).toLocaleString()}`}
                      </Text>
                    ))}
                  </View>

                  {LIMIT_ROWS.map((row) => (
                    <View key={row.key} style={styles.tableRow}>
                      <Text style={styles.cellLabel}>{row.label}</Text>
                      {plans.map((p) => (
                        <Text key={p.code} style={styles.cellVal}>
                          {formatLimit(p.limits?.[row.key])}
                        </Text>
                      ))}
                    </View>
                  ))}

                  {Object.keys(plans[plans.length - 1]?.features || {}).map((fKey) => (
                    <View key={fKey} style={styles.tableRow}>
                      <Text style={styles.cellLabel}>{formatFeatureLabel(fKey, catalog)}</Text>
                      {plans.map((p) => {
                        const enabled = p.features?.[fKey] === true;
                        return (
                          <View key={p.code} style={[styles.cellVal, { alignItems: 'center' }]}>
                            {enabled ? (
                              <Check size={15} color={colors.success} />
                            ) : (
                              <X size={14} color={colors.gray[300]} />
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
              const isCurrent = p.code === currentPlan?.code;
              const isHighlighted = highlightCode
                ? p.code === highlightCode
                : Boolean(p.isHighlighted || p.code === 'PRO');
              const matchedPkg = findPackage(p.code);
              const storeProduct = matchedPkg ? products?.[matchedPkg.product?.identifier] : null;
              const priceNum = Number(p.priceNGN ?? 0);
              const intervalLabel = String(p.interval || 'monthly').toLowerCase();

              return (
                <View
                  key={p.code}
                  style={[
                    styles.planCard,
                    isHighlighted && styles.planCardHighlighted,
                    isCurrent && styles.planCardCurrent,
                  ]}
                >
                  <View style={styles.headerRow}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.planCode}>{p.code}</Text>
                        {isHighlighted && !isCurrent && (
                          <View style={styles.recommendedPill}>
                            <Sparkles size={10} color="#065F46" />
                            <Text style={styles.recommendedPillText}>Recommended</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.planName}>{p.name}</Text>
                    </View>
                    {isCurrent && (
                      <View style={styles.currentBadge}>
                        <Text style={styles.currentBadgeText}>Current</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.priceRow}>
                    <Text style={styles.price}>
                      {storeProduct?.priceString ||
                        (priceNum === 0 ? 'Free' : `₦${priceNum.toLocaleString()}`)}
                    </Text>
                    {priceNum > 0 && <Text style={styles.interval}>/{intervalLabel}</Text>}
                  </View>

                  {p.description ? <Text style={styles.description}>{p.description}</Text> : null}

                  {/* Key Limits Strip */}
                  <View style={styles.limitsGrid}>
                    {LIMIT_ROWS.slice(0, 4).map((r) => (
                      <View key={r.key} style={styles.limitChip}>
                        <Text style={styles.limitChipVal}>{formatLimit(p.limits?.[r.key])}</Text>
                        <Text style={styles.limitChipLbl}>{r.label}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Enabled Features */}
                  <View style={styles.features}>
                    {Object.entries(p.features || {}).map(([key, enabled]) =>
                      enabled ? (
                        <View key={key} style={styles.featureRow}>
                          <Check size={15} color={colors.success} />
                          <Text style={styles.featureText}>{formatFeatureLabel(key, catalog)}</Text>
                        </View>
                      ) : null,
                    )}
                  </View>

                  {!isCurrent && (
                    <Button
                      variant={isHighlighted || p.code === 'ENTERPRISE' ? 'primary' : 'outline'}
                      fullWidth
                      loading={purchasing === p.code}
                      onPress={() => handlePurchase(p)}
                      style={{ marginTop: spacing[4] }}
                    >
                      {priceNum === 0 ? `Switch to ${p.name}` : `Upgrade to ${p.name}`}
                    </Button>
                  )}
                </View>
              );
            })
          )}

          {/* Restore Purchases (Required by App Store / helpful on Play Store) */}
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
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ECFDF5',
  },
  compareToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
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
  planCardCurrent: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  planCode: { fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.8 },
  planName: { fontSize: 18, fontWeight: '800', color: colors.gray[900], marginTop: 2 },
  recommendedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  recommendedPillText: { fontSize: 10, fontWeight: '800', color: '#065F46' },
  currentBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: { fontSize: 11, fontWeight: '800', color: '#047857' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  price: { fontSize: 28, fontWeight: '900', color: colors.gray[900] },
  interval: { fontSize: 13, color: colors.gray[500], marginLeft: 4 },
  description: { fontSize: 13, color: colors.gray[600], marginTop: 6, lineHeight: 19 },
  limitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  limitChip: {
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.gray[200],
    minWidth: '22%',
  },
  limitChipVal: { fontSize: 13, fontWeight: '800', color: colors.gray[900] },
  limitChipLbl: { fontSize: 10.5, color: colors.gray[500], marginTop: 1 },
  features: { marginTop: 14, gap: 7 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 13, color: colors.gray[700], flex: 1 },
  compareCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  compareTitle: { fontSize: 16, fontWeight: '800', color: colors.gray[900], marginBottom: 12 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  tableHeader: {
    backgroundColor: colors.gray[50],
    borderRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
  },
  headerText: { fontWeight: '800', color: colors.gray[900] },
  cellLabel: { width: 145, fontSize: 12, color: colors.gray[700], paddingRight: 8 },
  cellVal: { width: 82, fontSize: 12, color: colors.gray[800], textAlign: 'center' },
  restoreBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  restoreText: { fontSize: 13, fontWeight: '600', color: colors.gray[600] },
});
