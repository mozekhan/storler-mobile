// hooks/useSubscription.js
import { useState, useEffect, useCallback } from 'react';
import SubscriptionService from '../services/subscriptionService';
import useAuthStore from '../stores/authStore';

const FEATURE_ALIASES = {
  enterprise_dashboard: 'enterpriseDashboard',
  advanced_reports: 'advancedReports',
  warehouse_management: 'warehouseManagement',
  multi_store: 'multiStore',
  custom_product_fields: 'customProductFields',
  custom_pricing: 'customPricing',
  api_access: 'apiAccess',
  ai_product_studio: 'aiProductStudio',
  product_catalogue: 'productCatalogue',
  catalogue_pdf_export: 'cataloguePdfExport',
  quotation_management: 'quotationManagement',
  quotation_pdf_export: 'quotationPdfExport',
  custom_document_templates: 'customDocumentTemplates',
};

const ENTERPRISE_DEFAULT_FEATURES = new Set([
  'enterpriseDashboard',
  'productCatalogue',
  'cataloguePdfExport',
  'quotationManagement',
  'quotationPdfExport',
  'customDocumentTemplates',
  'aiProductStudio',
  'warehouseManagement',
  'multiStore',
  'advancedReports',
  'customProductFields',
  'customPricing',
  'apiAccess',
]);

export const useSubscription = () => {
  const activeBusinessId = useAuthStore((s) => s.activeBusiness?._id || s.user?.currentBusinessId || null);
  const storeVersion = useAuthStore((s) => s.storeVersion);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const fetch = useCallback(async () => {
    if (!isAuthenticated) {
      setData(null);
      setLoading(false);
      return;
    }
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
  }, [isAuthenticated, activeBusinessId, storeVersion]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const hasFeature = useCallback(
    (key) => {
      const subscription = data?.subscription;
      const plan = data?.plan;
      if (!subscription || !plan) return false;
      if (!['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(subscription.status)) return false;

      const canonical = FEATURE_ALIASES[key] || key;
      if (plan.features?.[canonical] === true || plan.features?.[key] === true) {
        return true;
      }

      const normCode = String(plan.code || subscription.planCode || '').trim().toUpperCase();
      if (normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) {
        if (ENTERPRISE_DEFAULT_FEATURES.has(canonical) && plan.features?.[canonical] !== false) {
          return true;
        }
      } else if (normCode === 'PRO' || normCode.startsWith('PRO')) {
        if (canonical === 'aiProductStudio' && plan.features?.[canonical] !== false) {
          return true;
        }
      }
      return false;
    },
    [data],
  );

  const getLimit = useCallback(
    (key) => {
      const plan = data?.plan;
      const normCode = String(plan?.code || data?.subscription?.planCode || '').trim().toUpperCase();
      const raw = plan?.limits?.[key];
      if (typeof raw === 'number') {
        if ((normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) && ['cataloguesPerMonth', 'quotationsPerMonth'].includes(key) && raw === 0) {
          return -1;
        }
        return raw;
      }
      if ((normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) && ['cataloguesPerMonth', 'quotationsPerMonth'].includes(key)) {
        return -1;
      }
      return 0;
    },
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
