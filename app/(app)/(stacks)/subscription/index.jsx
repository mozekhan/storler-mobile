// app/(app)/(stacks)/subscription/index.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Crown,
  ArrowRight,
  CheckCircle,
  Lock,
  Receipt,
  Layers,
  Calendar,
} from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../stores/upgradePromptStore';
import { colors, spacing, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { FriendlyErrorState } from '../../../../components/ui/ErrorStates';
import {
  PlanRequiredBanner,
  PremiumFeatureBadge,
} from '../../../../components/subscription';

const USAGE_KEYS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff Members' },
  { key: 'customers', label: 'Customers' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Studio Photos (Monthly)' },
  { key: 'cataloguesPerMonth', label: 'Catalogues (Monthly)' },
  { key: 'quotationsPerMonth', label: 'Quotations (Monthly)' },
];

// Canonical feature list aligned 1:1 with backend FEATURE_METADATA
const CANONICAL_FEATURES = [
  { key: 'multiStore', label: 'Multi-Store Operations' },
  { key: 'warehouseManagement', label: 'Warehouse & Stock Release' },
  { key: 'advancedReports', label: 'Advanced Business Reports & BI' },
  { key: 'customPricing', label: 'Universal Pricing Engine' },
  { key: 'customProductFields', label: 'Custom Product Fields' },
  { key: 'aiProductStudio', label: 'AI Product Studio' },
  { key: 'enterpriseDashboard', label: 'Enterprise Web Portal' },
  { key: 'productCatalogue', label: 'Branded Product Catalogues' },
  { key: 'cataloguePdfExport', label: 'Catalogue PDF Export' },
  { key: 'quotationManagement', label: 'Quotation Management' },
  { key: 'quotationPdfExport', label: 'Quotation PDF Export' },
  { key: 'customDocumentTemplates', label: 'Document Design Studio' },
  { key: 'apiAccess', label: 'API Access' },
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const {
    subscription,
    plan,
    catalog,
    loading,
    error,
    refresh,
    getUsageInfo,
    getRequiredPlan,
  } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const priceNum = Number(plan?.priceNGN ?? 0);
  const billingPeriodCode = String(subscription?.billingPeriod || plan?.interval || 'MONTHLY').toUpperCase();
  const billingPeriodLabelMap = {
    MONTHLY: 'Monthly',
    QUARTERLY: '3 Months',
    SEMI_ANNUAL: '6 Months',
    YEARLY: 'Yearly',
  };
  const billingPeriodLabel =
    subscription?.billingPeriodLabel || billingPeriodLabelMap[billingPeriodCode] || 'Monthly';
  const totalAmount =
    typeof subscription?.totalAmount === 'number' && subscription.totalAmount > 0
      ? subscription.totalAmount
      : priceNum;
  const statusLabel = String(subscription?.status || 'ACTIVE').toUpperCase();
  const renewDate = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  // Sort canonical features: included first, then upgradeable
  const featureRows = CANONICAL_FEATURES.map((f) => ({
    ...f,
    label: catalog?.features?.[f.key]?.label || f.label,
    enabled: plan?.features?.[f.key] === true,
  })).sort((a, b) => Number(b.enabled) - Number(a.enabled));

  return (
    <Screen header={<ScreenHeader title="Subscription" showBack />}>
      {loading && !plan ? (
        <StorlerLoader message="Loading subscription details…" />
      ) : error && !plan ? (
        <FriendlyErrorState
          title={error.title || 'Couldn’t Load Subscription'}
          message={error.userMessage || 'Please check your connection and try again.'}
          requestId={error.requestId}
          onRetry={onRefresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <PlanRequiredBanner />

          {/* Hero Plan Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroIcon}>
                <Crown size={24} color="#FFFFFF" />
              </View>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusPillText}>{statusLabel}</Text>
              </View>
            </View>

            <Text style={styles.heroLabel}>Current Subscription</Text>
            <Text style={styles.heroTitle}>{plan?.name || 'Free Plan'}</Text>

            <View style={styles.heroPriceRow}>
              <Text style={styles.heroPrice}>
                {priceNum === 0 ? 'Free' : `₦${totalAmount.toLocaleString()}`}
              </Text>
              {priceNum > 0 && (
                <Text style={styles.heroInterval}>
                  / {billingPeriodLabel}
                  {Number(subscription?.discountPercent) > 0
                    ? ` (${subscription.discountPercent}% off)`
                    : ''}
                </Text>
              )}
            </View>

            {renewDate && (
              <View style={styles.heroDateRow}>
                <Calendar size={13} color="#C7D2FE" />
                <Text style={styles.heroMeta}>
                  {statusLabel === 'TRIAL' ? 'Trial ends' : 'Renews'} {renewDate}
                </Text>
              </View>
            )}

            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.heroPrimaryBtn}
                onPress={() => router.push('/(app)/(stacks)/subscription/plans')}
                activeOpacity={0.85}
              >
                <Text style={styles.heroPrimaryBtnText}>
                  {plan?.code === 'ENTERPRISE' ? 'Manage Plans' : 'Upgrade Plan'}
                </Text>
                <ArrowRight size={15} color="#5B4FE9" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.heroSecondaryBtn}
                onPress={() =>
                  router.push({
                    pathname: '/(app)/(stacks)/subscription/plans',
                    params: { compare: '1' },
                  })
                }
                activeOpacity={0.85}
              >
                <Layers size={14} color="#FFFFFF" />
                <Text style={styles.heroSecondaryBtnText}>Compare</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Billing History Link */}
          <TouchableOpacity
            style={styles.historyRow}
            onPress={() => router.push('/(app)/(stacks)/subscription/history')}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.historyIconBox}>
                <Receipt size={17} color="#5B4FE9" />
              </View>
              <Text style={styles.historyText}>View Billing & Payment History</Text>
            </View>
            <ArrowRight size={16} color={colors.gray[400]} />
          </TouchableOpacity>

          {/* Usage & Limits */}
          <Card style={{ marginTop: spacing[4] }}>
            <Text style={styles.sectionTitle}>Plan Usage & Limits</Text>
            {USAGE_KEYS.map(({ key, label }) => {
              const info = getUsageInfo(key);
              if (!info) return null;
              const unlimited = info.status === 'unlimited';
              const restricted = info.status === 'restricted';
              const pct = unlimited ? 0 : info.percent;
              return (
                <View key={key} style={styles.usageRow}>
                  <View style={styles.usageHeader}>
                    <Text style={styles.usageLabel}>{label}</Text>
                    <Text
                      style={[
                        styles.usageValue,
                        unlimited && { color: '#059669' },
                        restricted && { color: colors.gray[400] },
                      ]}
                    >
                      {unlimited
                        ? `${info.current} / Unlimited`
                        : restricted
                          ? 'Not in plan'
                          : `${info.current} / ${info.limit}`}
                    </Text>
                  </View>
                  {!unlimited && !restricted && (
                    <View style={styles.usageBar}>
                      <View
                        style={[
                          styles.usageFill,
                          info.status === 'reached' && { backgroundColor: colors.error },
                          info.status === 'approaching' && { backgroundColor: colors.warning },
                          { width: `${pct}%` },
                        ]}
                      />
                    </View>
                  )}
                </View>
              );
            })}
          </Card>

          {/* Included & Upgradeable Features (strictly canonical) */}
          <Card style={{ marginTop: spacing[4] }}>
            <Text style={styles.sectionTitle}>Included & Upgradeable Features</Text>
            {featureRows.map(({ key, label, enabled }) => {
              const meta = catalog?.features?.[key];
              const reqPlan = getRequiredPlan(key);

              return (
                <TouchableOpacity
                  key={key}
                  disabled={enabled}
                  activeOpacity={0.75}
                  onPress={() =>
                    showUpgrade({
                      code: 'FEATURE_NOT_INCLUDED',
                      title: `Unlock ${label}`,
                      message:
                        meta?.shortDescription ||
                        `${label} is available on the ${reqPlan} plan. Upgrade to unlock it.`,
                      feature: key,
                      featureLabel: label,
                      benefits: meta?.benefits || [],
                      requiredPlan: reqPlan,
                      currentPlan: plan?.code,
                    })
                  }
                  style={styles.featureRow}
                >
                  {enabled ? (
                    <CheckCircle size={18} color="#059669" />
                  ) : (
                    <Lock size={16} color="#D97706" />
                  )}
                  <Text style={[styles.featureLabel, !enabled && { color: colors.gray[600] }]}>
                    {label}
                  </Text>
                  {!enabled && <PremiumFeatureBadge plan={reqPlan} locked />}
                </TouchableOpacity>
              );
            })}
          </Card>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  heroCard: {
    backgroundColor: '#5B4FE9',
    borderRadius: radius.xl,
    padding: spacing[5],
    ...shadows.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ECFDF5',
    letterSpacing: 0.6,
  },
  heroLabel: {
    fontSize: 11.5,
    color: '#C7D2FE',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  heroTitle: { fontSize: 23, fontWeight: '900', color: colors.white, marginTop: 3 },
  heroPriceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 6 },
  heroPrice: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  heroInterval: { fontSize: 13, color: '#E0E7FF', marginLeft: 4, fontWeight: '600' },
  heroDateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  heroMeta: { fontSize: 12.5, color: '#E0E7FF', fontWeight: '500' },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing[4],
  },
  heroPrimaryBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: radius.lg,
  },
  heroPrimaryBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  heroSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  heroSecondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  historyRow: {
    marginTop: spacing[3],
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  historyIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyText: { fontSize: 14, fontWeight: '700', color: colors.gray[800] },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.gray[900], marginBottom: 12 },
  usageRow: { marginBottom: 12 },
  usageHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  usageLabel: { fontSize: 13, color: colors.gray[700], fontWeight: '600' },
  usageValue: { fontSize: 13, color: colors.gray[900], fontWeight: '800' },
  usageBar: { height: 6, backgroundColor: colors.gray[200], borderRadius: 999, overflow: 'hidden' },
  usageFill: { height: '100%', backgroundColor: '#5B4FE9', borderRadius: 999 },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  featureLabel: { flex: 1, fontSize: 13.5, fontWeight: '600', color: colors.gray[900] },
});
