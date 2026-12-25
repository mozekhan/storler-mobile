// hooks/useBusiness.js
import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import { ENDPOINTS } from '../constants/apiEndpoints';
import useAuthStore from '../stores/authStore';

export const useBusiness = () => {
  const store = useAuthStore() || {};
  const user = store.user || null;
  const isAuthenticated = Boolean(store.isAuthenticated);
  const storeBusinesses = Array.isArray(store.businesses) ? store.businesses : null;
  const storeActiveBusiness = store.activeBusiness || null;
  const setStoreBusinesses = store.setBusinesses;
  const setStoreActiveBusiness = store.setActiveBusiness;
  const refreshUser = store.refreshUser;

  // Local fallbacks guarantee safe operation even across hot-reload/partial store state
  const [localBusinesses, setLocalBusinesses] = useState([]);
  const [localActiveBusiness, setLocalActiveBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const businesses = storeBusinesses ?? localBusinesses;
  const activeBusiness = storeActiveBusiness ?? localActiveBusiness;

  const updateBusinesses = useCallback(
    (list) => {
      const safeList = Array.isArray(list) ? list : [];
      if (typeof setStoreBusinesses === 'function') {
        setStoreBusinesses(safeList);
      } else {
        setLocalBusinesses(safeList);
      }
    },
    [setStoreBusinesses],
  );

  const updateActiveBusiness = useCallback(
    async (biz) => {
      if (typeof setStoreActiveBusiness === 'function') {
        await setStoreActiveBusiness(biz);
      } else {
        setLocalActiveBusiness(biz || null);
        if (biz) {
          await AsyncStorage.setItem('activeBusiness', JSON.stringify(biz)).catch(() => {});
        } else {
          await AsyncStorage.removeItem('activeBusiness').catch(() => {});
        }
      }
    },
    [setStoreActiveBusiness],
  );

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !user) {
      updateBusinesses([]);
      await updateActiveBusiness(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get(ENDPOINTS.BUSINESSES.LIST);
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      updateBusinesses(list);

      let storedId = activeBusiness?._id || null;
      if (!storedId) {
        try {
          const raw = await AsyncStorage.getItem('activeBusiness');
          storedId = raw ? JSON.parse(raw)?._id : null;
        } catch {}
      }

      const active =
        list.find((b) => storedId && String(b._id) === String(storedId)) ||
        list.find((b) => String(b._id) === String(user.currentBusinessId)) ||
        list[0] ||
        null;

      await updateActiveBusiness(active);
    } catch (err) {
      if (err?.response?.status && err.response.status !== 401) {
        console.warn('[useBusiness] refresh failed:', err.response.status, err?.message);
      } else if (!err?.response) {
        console.warn('[useBusiness] network unavailable during refresh:', err?.message);
      }
    } finally {
      setLoading(false);
    }
  }, [user, isAuthenticated, activeBusiness?._id, updateBusinesses, updateActiveBusiness]);

  const businessCount = businesses?.length ?? 0;
  const fetchedForUserRef = useRef(null);

  useEffect(() => {
    const uid = user?._id || user?.id || null;
    if (!isAuthenticated || !uid) {
      fetchedForUserRef.current = null;
      setLoading(false);
      return;
    }
    if (businessCount === 0 && fetchedForUserRef.current !== uid) {
      fetchedForUserRef.current = uid;
      refresh();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, user?._id, user?.id, businessCount, refresh]);

  const switchBusiness = useCallback(
    async (businessId) => {
      if (!businessId) return;
      const target = (businesses || []).find((b) => String(b._id) === String(businessId));
      if (target) {
        await updateActiveBusiness(target);
      }
      try {
        await api.post(ENDPOINTS.ENTERPRISE.SWITCH_BUSINESS, { businessId });
        await refreshUser?.();
      } catch (err) {
        console.warn('[useBusiness] switchBusiness endpoint note:', err?.response?.status);
      }
      await refresh();
    },
    [businesses, updateActiveBusiness, refreshUser, refresh],
  );

  return { businesses, activeBusiness, loading, refresh, switchBusiness };
};

export default useBusiness;
