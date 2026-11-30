// hooks/useSubscription.js
import { useState, useEffect, useCallback } from 'react';
import SubscriptionService from '../services/subscriptionService';

export const useSubscription = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await SubscriptionService.getCurrent();
      setData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const hasFeature = useCallback(
    (key) => data?.plan?.features?.[key] === true,
    [data],
  );

  const getLimit = useCallback(
    (key) => data?.plan?.limits?.[key] ?? 0,
    [data],
  );

  const getUsage = useCallback(
    (key) => data?.usage?.[key] ?? 0,
    [data],
  );

  const canAdd = useCallback(
    (key) => {
      const limit = getLimit(key);
      if (limit === -1) return true;
      return getUsage(key) < limit;
    },
    [getLimit, getUsage],
  );

  return {
    subscription: data?.subscription,
    plan: data?.plan,
    usage: data?.usage,
    loading,
    error,
    refresh: fetch,
    hasFeature,
    getLimit,
    getUsage,
    canAdd,
  };
};

export default useSubscription;