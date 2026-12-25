// components/ui/UpgradeModal.jsx
import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Crown, ArrowRight, X, ShieldAlert, Sparkles, Check, Layers } from 'lucide-react-native';
import useUpgradePromptStore from '../../stores/upgradePromptStore';
import useSubscriptionStore from '../../stores/subscriptionStore';
import { radius } from '../../constants/tokens';

/**
 * Unified subscription upgrade modal rendered once globally in app/_layout.jsx.
 * Pulls live plan pricing, limits, and benefits from useSubscriptionStore (never hardcoded).
 */
export default function UpgradeModal() {
  const router = useRouter();
  const {
    visible,
    code,
    title,
    message,
    feature,
    featureLabel,
    limitKey,
    benefits,
    requiredPlan,
    currentPlan,
    limit,
    current,
    returnTo,
    hideUpgrade,
  } = useUpgradePromptStore();

  const plans = useSubscriptionStore((s) => s.plans);
  const activePlan = useSubscriptionStore((s) => s.data?.plan);
  const catalog = useSubscriptionStore((s) => s.catalog || s.data?.catalog);
  const fetchPlans = useSubscriptionStore((s) => s.fetchPlans);
  const getPlanByCode = useSubscriptionStore((s) => s.getPlanByCode);
  const getRequiredPlan = useSubscriptionStore((s) => s.getRequiredPlan);
  const getRequiredPlanForLimit = useSubscriptionStore((s) => s.getRequiredPlanForLimit);

  useEffect(() => {
    if (visible && (!plans || plans.length === 0)) {
      fetchPlans();
    }
  }, [visible, plans, fetchPlans]);

  if (!visible) return null;

  const isExpired = code === 'SUBSCRIPTION_EXPIRED' || code === 'SUBSCRIPTION_INACTIVE' || code === 'NO_SUBSCRIPTION';
  const isLimit = code === 'LIMIT_EXCEEDED' || code === 'QUOTA_EXCEEDED';

  const resolvedCurrentPlan = currentPlan || activePlan?.code || 'FREE';
  const resolvedRequiredPlan =
    requiredPlan ||
    (feature ? getRequiredPlan(feature) : null) ||
    (limitKey ? getRequiredPlanForLimit(limitKey, limit) : null);
  const recommendedPlanObj = resolvedRequiredPlan ? getPlanByCode(resolvedRequiredPlan) : null;
  const planDisplayNameMap = { FREE: 'Free', BASIC: 'Basic', PRO: 'Professional', ENTERPRISE: 'Enterprise' };
  const recommendedLabel =
    recommendedPlanObj?.name ||
    (resolvedRequiredPlan ? planDisplayNameMap[String(resolvedRequiredPlan).toUpperCase()] || resolvedRequiredPlan : null);

  const featureMeta = feature ? catalog?.features?.[feature] : null;
  const displayBenefits =
    benefits?.length > 0
      ? benefits
      : Array.isArray(featureMeta?.benefits)
      ? featureMeta.benefits
      : [];

  const usagePercent =
    limit != null && limit > 0
      ? Math.min(100, Math.round(((current ?? limit) / limit) * 100))
      : 100;

  const badgeLabel = isExpired
    ? 'SUBSCRIPTION INACTIVE'
    : isLimit
    ? 'PLAN LIMIT REACHED'
    : resolvedRequiredPlan
    ? `${String(resolvedRequiredPlan).toUpperCase()} PLAN`
    : 'PLAN UPGRADE';

  const navigateToPlans = (compareMode = false) => {
    hideUpgrade();
    const params = {};
    if (resolvedRequiredPlan) params.highlight = String(resolvedRequiredPlan).toUpperCase();
    if (returnTo) params.returnTo = returnTo;
    if (compareMode) params.compare = '1';
    router.push({ pathname: '/(app)/(stacks)/subscription/plans', params });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={hideUpgrade}
    >
      <Pressable style={styles.backdrop} onPress={hideUpgrade}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <TouchableOpacity
            onPress={hideUpgrade}
            style={styles.closeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Close upgrade dialog"
          >
            <X size={20} color="#94A3B8" />
          </TouchableOpacity>

          <ScrollView
            style={{ width: '100%' }}
            contentContainerStyle={{ alignItems: 'center' }}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconCircle}>
              {isExpired ? (
                <ShieldAlert size={28} color="#F59E0B" />
              ) : (
                <Crown size={28} color="#F59E0B" />
              )}
            </View>

            <View style={styles.badge}>
              <Sparkles size={11} color="#34D399" />
              <Text style={styles.badgeText}>{badgeLabel}</Text>
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>

            {/* Current Plan & Usage Box */}
            <View style={styles.metaBox}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Current Plan</Text>
                <Text style={styles.metaBold}>{String(resolvedCurrentPlan).toUpperCase()}</Text>
              </View>
              {recommendedPlanObj ? (
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Recommended</Text>
                  <Text style={styles.metaAccent}>
                    {recommendedPlanObj.name} · ₦
                    {Number(recommendedPlanObj.priceNGN ?? 0).toLocaleString()}/
                    {String(recommendedPlanObj.interval || 'month').toLowerCase()}
                  </Text>
                </View>
              ) : resolvedRequiredPlan ? (
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Minimum Plan</Text>
                  <Text style={styles.metaAccent}>{String(resolvedRequiredPlan).toUpperCase()}</Text>
                </View>
              ) : null}

              {limit != null && limit >= 0 ? (
                <View style={{ marginTop: 8 }}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Current Usage</Text>
                    <Text style={styles.metaWarn}>
                      {current ?? limit} / {limit}
                    </Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${usagePercent}%` }]} />
                  </View>
                </View>
              ) : null}
            </View>

            {/* Benefits list */}
            {displayBenefits.length > 0 ? (
              <View style={styles.benefitsBox}>
                {displayBenefits.slice(0, 3).map((b, idx) => (
                  <View key={idx} style={styles.benefitRow}>
                    <Check size={14} color="#34D399" />
                    <Text style={styles.benefitText}>{b}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigateToPlans(false)}
              accessibilityRole="button"
            >
              <Crown size={16} color="#0F172A" />
              <Text style={styles.primaryBtnText}>
                {isExpired
                  ? 'Renew or Upgrade Plan'
                  : resolvedRequiredPlan
                  ? `Upgrade to ${planDisplayNameMap[String(resolvedRequiredPlan).toUpperCase()] || resolvedRequiredPlan}`
                  : 'Upgrade Plan'}
              </Text>
              <ArrowRight size={16} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.secondaryRow}>
              <TouchableOpacity
                style={styles.compareBtn}
                onPress={() => navigateToPlans(true)}
                accessibilityRole="button"
              >
                <Layers size={14} color="#A7F3D0" />
                <Text style={styles.compareBtnText}>Compare Plans</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dismissBtn}
                onPress={hideUpgrade}
                accessibilityRole="button"
              >
                <Text style={styles.dismissBtnText}>Maybe Later</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '86%',
    backgroundColor: '#0F172A',
    borderRadius: radius?.xl ?? 22,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.22)',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 4,
    zIndex: 10,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A7F3D0',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  message: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  metaBox: {
    marginTop: 14,
    width: '100%',
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderRadius: 14,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  metaBold: {
    fontSize: 12.5,
    color: '#F8FAFC',
    fontWeight: '800',
  },
  metaAccent: {
    fontSize: 12.5,
    color: '#34D399',
    fontWeight: '800',
  },
  metaWarn: {
    fontSize: 12.5,
    color: '#FBBF24',
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 999,
  },
  benefitsBox: {
    marginTop: 12,
    width: '100%',
    gap: 6,
    paddingHorizontal: 4,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    flex: 1,
    fontSize: 12.5,
    color: '#E2E8F0',
    lineHeight: 18,
  },
  primaryBtn: {
    marginTop: 18,
    width: '100%',
    backgroundColor: '#10B981',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  secondaryRow: {
    marginTop: 10,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.28)',
  },
  compareBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  dismissBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  dismissBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
