// hooks/usePurchase.js
import { useState, useCallback } from 'react';
import purchaseProvider from '../services/paymentProviders';
import { useAuth } from './useAuth';

export const usePurchase = () => {
  const { activeBusiness } = useAuth();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState({});
  const [plans, setPlans] = useState([]);
  const [packages, setPackages] = useState([]);
  const [error, setError] = useState(null);

  const appUserId = activeBusiness?._id;

  const loadProducts = useCallback(async () => {
    if (!appUserId) {
      setError(new Error('No active business'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await purchaseProvider.getAvailableProducts(appUserId);
      setProducts(result.products || {});
      setPlans(result.plans || []);
      setPackages(result.packages || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [appUserId]);

  const purchase = useCallback(
    async (packageId, metadata) => {
      if (!appUserId) return { success: false, error: 'No active business' };
      setLoading(true);
      setError(null);
      try {
        const result = await purchaseProvider.purchase(appUserId, packageId, metadata);
        return result;
      } catch (err) {
        setError(err);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [appUserId],
  );

  const restore = useCallback(async () => {
    if (!appUserId) return { success: false, error: 'No active business' };
    setLoading(true);
    try {
      return await purchaseProvider.restore(appUserId);
    } finally {
      setLoading(false);
    }
  }, [appUserId]);

  return {
    loading,
    error,
    products,
    plans,
    packages,
    loadProducts,
    purchase,
    restore,
    appUserId,
  };
};

export default usePurchase;