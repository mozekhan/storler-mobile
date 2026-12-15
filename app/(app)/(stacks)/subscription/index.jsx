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
import { Crown, ArrowRight, CheckCircle, Lock, Receipt } from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../stores/upgradePromptStore';
import { colors, spacing, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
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
  { key: 'aiEnhancementsPerMonth', label: 'AI Studio Enhancements (Monthly)' },
  { key: 'cataloguesPerMonth', label: 'Catalogues (Monthly)' },
  { key: 'quotationsPerMonth', label: 'Quotations (Monthly)' },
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
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <PlanRequiredBanner />

          {/* Hero plan card */}
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Crown size={28} color={colors.white} />
            </View>
            <Text style={styles.heroLabel}>Current Plan</Text>
            <Text style={styles.heroTitle}>{plan?.name || 'Free Plan'}</Text>
            {subscription && (
              <Text style={styles.heroMeta}>
                {subscription.status} · Renews{' '}
                {subscription.currentPeriodEnd
                  ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                  : 'N/A'}
              </Text>
            )}
            <Button
              variant="secondary"
              size="md"
              onPress={() => router.push('/(app)/(stacks)/subscription/plans')}
              icon={<ArrowRight size={16} color={colors.gray[900]} />}
              iconPosition="right"
              style={{ marginTop: spacing[4] }}
            >
              {plan?.code === 'ENTERPRISE' ? 'Compare & Manage Plans' : 'Upgrade Plan'}
            </Button>
          </View>

          {/* Billing History Link */}
          <TouchableOpacity
            style={styles.historyRow}
            onPress={() => router.push('/(app)/(stacks)/subscription/history')}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Receipt size={18} color={colors.primary} />
              <Text style={styles.historyText}>View Billing & Payment History</Text>
            </View>
            <ArrowRight size={16} color={colors.gray[400]} />
          </TouchableOpacity>

          {/* Usage */}
          <Card style={{ marginTop: spacing[4] }}>
            <Text style={styles.sectionTitle}>Plan Usage & Limits</Text>
            {USAGE_KEYS.map(({ key, label }) => {
              const info = getUsageInfo(key);
              if (!info) return null;
              const unlimited = info.status === 'unlimited';
              const pct = unlimited ? 0 : info.percent;
              return (
                <View key={key} style={styles.usageRow}>
                  <View style={styles.usageHeader}>
                    <Text style={styles.usageLabel}>{label}</Text>
                    <Text style={styles.usageValue}>
                      {info.current} / {unlimited ? '∞' : info.limit}
                    </Text>
                  </View>
                  {!unlimited && (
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

          {/* Features — Locked features are clickable upgrade opportunities */}
          <Card style={{ marginTop: spacing[4] }}>
            <Text style={styles.sectionTitle}>Included & Upgradeable Features</Text>
            {Object.entries(plan?.features || {}).map(([key, enabled]) => {
              const meta = catalog?.features?.[key];
              const label =
                meta?.label ||
                key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, (s) => s.toUpperCase())
                  .trim();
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
                    <CheckCircle size={18} color={colors.success} />
                  ) : (
                    <Lock size={17} color="#D97706" />
                  )}
                  <Text style={[styles.featureLabel, !enabled && { color: colors.gray[700] }]}>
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
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  heroCard: {
    backgroundColor: '#0F172A',
    borderRadius: radius.xl,
    padding: spacing[5],
    alignItems: 'center',
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  heroLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  heroTitle: { fontSize: 24, fontWeight: '900', color: colors.white, marginTop: 4 },
  heroMeta: { fontSize: 12.5, color: '#CBD5E1', marginTop: 4 },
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
  historyText: { fontSize: 14, fontWeight: '700', color: colors.gray[800] },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.gray[900], marginBottom: 12 },
  usageRow: { marginBottom: 12 },
  usageHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  usageLabel: { fontSize: 13, color: colors.gray[700], fontWeight: '600' },
  usageValue: { fontSize: 13, color: colors.gray[900], fontWeight: '800' },
  usageBar: { height: 6, backgroundColor: colors.gray[200], borderRadius: 999, overflow: 'hidden' },
  usageFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  featureLabel: { flex: 1, fontSize: 13.5, fontWeight: '600', color: colors.gray[900] },
});
