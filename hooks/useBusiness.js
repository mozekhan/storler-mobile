// hooks/useBusiness.js
import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { ENDPOINTS } from '../constants/apiEndpoints';
import { useAuth } from './useAuth';

export const useBusiness = () => {
  const { user, isAuthenticated } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [activeBusiness, setActiveBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setBusinesses([]);
      setActiveBusiness(null);
      setLoading(false);
      return;
    }
    try {
      // Use /businesses (no tenantScope required) so this works even before
      // X-Business-Id is set in AsyncStorage — safe for startup routing.
      const res = await api.get(ENDPOINTS.BUSINESSES.LIST);
      const list = res.data?.data || [];
      setBusinesses(list);
      // Mark current business from user.currentBusinessId
      const active =
        list.find((b) => String(b._id) === String(user.currentBusinessId)) ||
        list[0] ||
        null;
      setActiveBusiness(active);
    } catch (err) {
      console.error('[useBusiness] refresh failed:', err?.response?.status, err?.message);
      // On API error, preserve current state rather than wiping businesses —
      // this prevents a transient network failure from triggering onboarding.
      setLoading(false);
      return;
    }
    setLoading(false);
  }, [user, isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchBusiness = useCallback(async (businessId) => {
    if (!businessId) return;
    try {
      await api.post(ENDPOINTS.ENTERPRISE.SWITCH_BUSINESS, { businessId });
      await refresh();
    } catch (err) {
      // ⚠️ This call may 403 on FREE plans (requires enterpriseGate).
      // The switch is non-critical for onboarding — the local state
      // already reflects the newly-created business via refresh().
      console.warn('[useBusiness] switchBusiness failed:', err?.response?.status);
    }
  }, [refresh]);

  return { businesses, activeBusiness, loading, refresh, switchBusiness };
};

export default useBusiness;