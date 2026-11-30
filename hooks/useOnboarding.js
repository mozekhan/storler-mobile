// hooks/useOnboarding.js
import { useState, useCallback } from 'react';
import api from '../services/api';
import { ENDPOINTS } from '../constants/apiEndpoints';
import { useBusiness } from './useBusiness';
import useAuthStore from '../stores/authStore';

export const useOnboarding = () => {
  const { refresh: refreshBusinesses } = useBusiness();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // STEP 1 — create the business only
  const createBusiness = useCallback(async (data) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post(ENDPOINTS.BUSINESSES.CREATE, {
        name: data.businessName,
        category: data.businessCategory,
        currency: data.currency || 'NGN',
        timezone: data.timezone || 'Africa/Lagos',
      });

      // Backend returns { business, membership, subscription }
      const business = res.data?.data?.business;
      if (!business?._id) {
        throw new Error('Business creation failed — no business returned');
      }

      // Refresh user (onboardingStep → 'business_created') + business list
      try {
        await useAuthStore.getState().refreshUser?.();
      } catch (e) {
        console.warn('[useOnboarding] refreshUser failed:', e?.message);
      }
      await refreshBusinesses();

      setLoading(false);
      return business;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create business';
      setError(msg);
      setLoading(false);
      throw new Error(msg);
    }
  }, [refreshBusinesses]);

  // STEP 2 — create the first store under an existing business
  const createStore = useCallback(async (businessId, data) => {
    if (!businessId) throw new Error('Missing business ID for store creation');
    setLoading(true);
    setError(null);
    try {
      const res = await api.post(ENDPOINTS.BUSINESSES.CREATE_STORE(businessId), {
        name: data.storeName,
        code: data.storeCode,
        address: data.storeAddress || data.address || {},
        phone: data.storePhone || data.phone || '',
        email: data.storeEmail || data.email || '',
      });

      const store = res.data?.data;
      if (!store?._id) throw new Error('Store creation failed — no store returned');

      try {
        await useAuthStore.getState().refreshUser?.();
      } catch (e) {
        console.warn('[useOnboarding] refreshUser failed:', e?.message);
      }
      await refreshBusinesses();

      setLoading(false);
      return store;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create store';
      setError(msg);
      setLoading(false);
      throw new Error(msg);
    }
  }, [refreshBusinesses]);

  // STEP 3 — mark onboarding complete
  const completeOnboarding = useCallback(async (businessId) => {
    if (!businessId) return;
    try {
      await api.post(ENDPOINTS.BUSINESSES.COMPLETE_ONBOARDING(businessId));
      try {
        await useAuthStore.getState().refreshUser?.();
      } catch {}
      await refreshBusinesses();
    } catch (err) {
      console.warn('[useOnboarding] completeOnboarding failed:', err?.message);
    }
  }, [refreshBusinesses]);

  return { createBusiness, createStore, completeOnboarding, loading, error };
};

export default useOnboarding;