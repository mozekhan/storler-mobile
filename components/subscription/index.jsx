// components/subscription/index.jsx
// Reusable subscription-aware UI components for Storler Mobile.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Lock, Crown, Sparkles, ArrowRight, AlertTriangle } from 'lucide-react-native';
import useSubscription from '../../hooks/useSubscription';
import useUpgradePromptStore from '../../stores/upgradePromptStore';

/**
 * Compact plan / lock pill for menus, chips, and cards.
 */
export function PremiumFeatureBadge({ plan = 'PRO', locked = true, style }) {
  const label = String(plan || 'PRO').toUpperCase();
  return (
    <View style={[styles.badge, locked ? styles.badgeLocked : styles.badgeIncluded, style]}>
      {locked ? <Lock size={10} color="#B45309" /> : <Sparkles size={10} color="#047857" />}
      <Text style={[styles.badgeText, locked ? styles.badgeTextLocked : styles.badgeTextIncluded]}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Contextual usage progress bar (Products: 28 / 30) with normal / approaching / reached states.
 */
export function UsageLimitIndicator({ limitKey, label, style, returnTo }) {
  const { getUsageInfo, plan } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);

  const info = getUsageInfo(limitKey);
  if (!info || info.status === 'unlimited') return null;

  const isReached = info.status === 'reached' || info.status === 'restricted';
  const isApproaching = info.status === 'approaching';
  const fillColor = isReached ? '#EF4444' : isApproaching ? '#F59E0B' : '#10B981';

  const handleUpgrade = () => {
    showUpgrade({
      code: 'LIMIT_EXCEEDED',
      title: `Unlock More ${label || info.label || limitKey}`,
      message: `You're using ${info.current} of your ${info.limit} ${(label || info.label || limitKey).toLowerCase()} on the ${plan?.name || plan?.code || 'current'} plan. Upgrade for more capacity.`,
      limitKey,
      currentPlan: plan?.code,
      current: info.current,
      limit: info.limit,
      returnTo,
    });
  };

  return (
    <View
      style={[
        styles.usageCard,
        isReached && styles.usageCardReached,
        isApproaching && styles.usageCardApproaching,
        style,
      ]}
    >
      <View style={styles.usageHeader}>
        <Text style={styles.usageLabel}>{label || info.label || limitKey}</Text>
        <View style={styles.usageRight}>
          <Text style={[styles.usageCount, isReached && { color: '#DC2626' }]}>
            {info.current} / {info.limit}
          </Text>
          {(isReached || isApproaching) && (
            <TouchableOpacity onPress={handleUpgrade} style={styles.usageUpgradePill}>
              <Crown size={11} color="#0F172A" />
              <Text style={styles.usageUpgradeText}>Upgrade</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View style={styles.usageTrack}>
        <View style={[styles.usageFill, { width: `${info.percent}%`, backgroundColor: fillColor }]} />
      </View>
      {isReached ? (
        <Text style={styles.usageHintReached}>
          Plan limit reached — upgrade to add more {(label || limitKey).toLowerCase()}.
        </Text>
      ) : isApproaching ? (
        <Text style={styles.usageHintApproaching}>
          Approaching your plan limit ({info.remaining} remaining).
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Polished locked-feature card shown in place of hidden features or empty screens.
 */
export function LockedFeatureCard({
  featureKey,
  title,
  description,
  benefits = [],
  requiredPlan,
  returnTo,
  style,
}) {
  const { plan, getRequiredPlan, catalog } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);

  const meta = featureKey ? catalog?.features?.[featureKey] : null;
  const minPlan = requiredPlan || (featureKey ? getRequiredPlan(featureKey) : 'PRO');
  const displayTitle = title || meta?.label || 'Premium Feature';
  const displayDesc =
    description ||
    meta?.shortDescription ||
    `Unlock ${displayTitle} and more business capabilities with the ${minPlan} plan.`;
  const displayBenefits = benefits.length > 0 ? benefits : meta?.benefits || [];

  const handlePress = () => {
    showUpgrade({
      code: 'FEATURE_NOT_INCLUDED',
      title: `Unlock ${displayTitle}`,
      message: displayDesc,
      feature: featureKey,
      featureLabel: displayTitle,
      benefits: displayBenefits,
      requiredPlan: minPlan,
      currentPlan: plan?.code,
      returnTo,
    });
  };

  return (
    <View style={[styles.lockedCard, style]}>
      <View style={styles.lockedHeader}>
        <View style={styles.lockedIcon}>
          <Crown size={22} color="#F59E0B" />
        </View>
        <PremiumFeatureBadge plan={minPlan} locked />
      </View>

      <Text style={styles.lockedTitle}>{displayTitle}</Text>
      <Text style={styles.lockedDesc}>{displayDesc}</Text>

      {displayBenefits.slice(0, 2).map((b, i) => (
        <Text key={i} style={styles.lockedBenefit}>
          • {b}
        </Text>
      ))}

      <TouchableOpacity style={styles.lockedBtn} onPress={handlePress} activeOpacity={0.85}>
        <Crown size={15} color="#0F172A" />
        <Text style={styles.lockedBtnText}>Upgrade to {minPlan}</Text>
        <ArrowRight size={15} color="#0F172A" />
      </TouchableOpacity>
    </View>
  );
}

/**
 * Contextual top banner for expired/past-due subscriptions or plan notices.
 */
export function PlanRequiredBanner({ style }) {
  const { subscription, plan } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);

  if (!subscription) return null;
  const status = String(subscription.status || '').toUpperCase();
  if (!['EXPIRED', 'PAST_DUE', 'CANCELLED'].includes(status)) return null;

  return (
    <TouchableOpacity
      style={[styles.banner, style]}
      activeOpacity={0.85}
      onPress={() =>
        showUpgrade({
          code: 'SUBSCRIPTION_EXPIRED',
          title: status === 'PAST_DUE' ? 'Subscription Payment Due' : 'Subscription Expired',
          message:
            status === 'PAST_DUE'
              ? 'Your subscription payment is past due. Renew now to avoid service interruption.'
              : 'Your account is in read-only mode. Renew your plan to create and edit records.',
          currentPlan: plan?.code,
        })
      }
    >
      <AlertTriangle size={18} color="#F59E0B" />
      <View style={{ flex: 1 }}>
        <Text style={styles.bannerTitle}>
          {status === 'PAST_DUE' ? 'Payment Past Due' : 'Subscription Expired (Read-Only)'}
        </Text>
        <Text style={styles.bannerSub}>Tap to renew or upgrade your Storler plan</Text>
      </View>
      <ArrowRight size={16} color="#F59E0B" />
    </TouchableOpacity>
  );
}

/**
 * Declarative gate wrapper: renders children if entitled, or LockedFeatureCard if locked.
 */
export function SubscriptionGate({
  feature,
  title,
  description,
  benefits,
  requiredPlan,
  returnTo,
  children,
}) {
  const { hasFeature, loading } = useSubscription();
  if (loading) return children;
  if (hasFeature(feature)) return children;
  return (
    <LockedFeatureCard
      featureKey={feature}
      title={title}
      description={description}
      benefits={benefits}
      requiredPlan={requiredPlan}
      returnTo={returnTo}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeLocked: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  badgeIncluded: {
    backgroundColor: '#D1FAE5',
    borderColor: '#6EE7B7',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  badgeTextLocked: { color: '#92400E' },
  badgeTextIncluded: { color: '#065F46' },

  usageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  usageCardApproaching: {
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
  },
  usageCardReached: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  usageLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  usageRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  usageCount: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  usageUpgradePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  usageUpgradeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  usageTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    borderRadius: 999,
  },
  usageHintReached: {
    marginTop: 6,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#B91C1C',
  },
  usageHintApproaching: {
    marginTop: 6,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#B45309',
  },

  lockedCard: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 20,
    margin: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.22)',
  },
  lockedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  lockedIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  lockedDesc: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#CBD5E1',
    marginBottom: 10,
  },
  lockedBenefit: {
    fontSize: 12.5,
    color: '#A7F3D0',
    marginTop: 3,
    lineHeight: 18,
  },
  lockedBtn: {
    marginTop: 16,
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockedBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  bannerSub: {
    fontSize: 11.5,
    color: '#B45309',
    marginTop: 1,
  },
});
