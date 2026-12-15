// hooks/useSubscription.js
// Thin React hook backed by the global Zustand subscriptionStore so all mounted screens
// stay in sync immediately after plan upgrades or business switches.

import { useEffect, useCallback } from 'react';
import useAuthStore from '../stores/authStore';
import useSubscriptionStore from '../stores/subscriptionStore';

export const useSubscription = () => {
  const activeBusinessId = useAuthStore(
    (s) => s.activeBusiness?._id || s.user?.currentBusinessId || null,
  );
  const storeVersion = useAuthStore((s) => s.storeVersion);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const data = useSubscriptionStore((s) => s.data);
  const plans = useSubscriptionStore((s) => s.plans);
  const catalog = useSubscriptionStore((s) => s.catalog);
  const loading = useSubscriptionStore((s) => s.loading);
  const error = useSubscriptionStore((s) => s.error);
  const fetchCurrent = useSubscriptionStore((s) => s.fetchCurrent);
  const fetchPlans = useSubscriptionStore((s) => s.fetchPlans);
  const reset = useSubscriptionStore((s) => s.reset);
  const hasFeature = useSubscriptionStore((s) => s.hasFeature);
  const getLimit = useSubscriptionStore((s) => s.getLimit);
  const getUsage = useSubscriptionStore((s) => s.getUsage);
  const getUsageInfo = useSubscriptionStore((s) => s.getUsageInfo);
  const canAdd = useSubscriptionStore((s) => s.canAdd);
  const getRequiredPlan = useSubscriptionStore((s) => s.getRequiredPlan);
  const getPlanByCode = useSubscriptionStore((s) => s.getPlanByCode);

  const cacheKey = isAuthenticated ? `${activeBusinessId || 'default'}:${storeVersion}` : null;

  useEffect(() => {
    if (!isAuthenticated) {
      reset();
      return;
    }
    fetchCurrent({ cacheKey });
    if (plans.length === 0) {
      fetchPlans();
    }
  }, [isAuthenticated, cacheKey, fetchCurrent, fetchPlans, reset, plans.length]);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return null;
    await fetchPlans({ force: false });
    return fetchCurrent({ force: true, cacheKey });
  }, [isAuthenticated, fetchCurrent, fetchPlans, cacheKey]);

  return {
    subscription: data?.subscription || null,
    plan: data?.plan || null,
    usage: data?.usage || null,
    usageDetails: data?.usageDetails || null,
    featureRequirements: data?.featureRequirements || null,
    catalog: catalog || data?.catalog || null,
    plans,
    loading,
    error,
    refresh,
    hasFeature,
    getLimit,
    getUsage,
    getUsageInfo,
    canAdd,
    getRequiredPlan,
    getPlanByCode,
  };
};

export default useSubscription;
