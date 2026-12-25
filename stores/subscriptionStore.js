// stores/subscriptionStore.js
// Global Zustand store for active business subscription, entitlements, usage, and available plans.
// Ensures upgrading or switching businesses immediately updates EVERY mounted screen.

import { create } from 'zustand';
import SubscriptionService from '../services/subscriptionService';
import { normalizeError } from '../utils/errorNormalizer';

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
  data_export: 'dataExport',
  barcode_configuration: 'barcodeConfiguration',
};

const PLAN_TIER_ORDER = { FREE: 1, BASIC: 2, PRO: 3, ENTERPRISE: 4 };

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
  'dataExport',
  'barcodeConfiguration',
]);

const PRO_DEFAULT_FEATURES = new Set([
  'aiProductStudio',
  'dataExport',
  'barcodeConfiguration',
  'customPricing',
  'customProductFields',
  'advancedReports',
  'multiStore',
]);

let inFlightCurrent = null;
let inFlightPlans = null;

export const useSubscriptionStore = create((set, get) => ({
  data: null,
  plans: [],
  catalog: null,
  loading: false,
  plansLoading: false,
  error: null,
  plansError: null,
  lastFetchedKey: null,

  fetchCurrent: async ({ force = false, cacheKey = null } = {}) => {
    const state = get();
    if (!force && cacheKey && state.lastFetchedKey === cacheKey && state.data) {
      return state.data;
    }
    if (inFlightCurrent && !force) {
      return inFlightCurrent;
    }

    set({ loading: true, error: null });
    inFlightCurrent = SubscriptionService.getCurrent()
      .then((result) => {
        set({
          data: result,
          catalog: result?.catalog || get().catalog,
          loading: false,
          error: null,
          lastFetchedKey: cacheKey || get().lastFetchedKey,
        });
        return result;
      })
      .catch((err) => {
        const normalized = normalizeError(err, 'Unable to load subscription details.');
        set({
          loading: false,
          error: normalized,
        });
        return null;
      })
      .finally(() => {
        inFlightCurrent = null;
      });

    return inFlightCurrent;
  },

  fetchPlans: async ({ force = false } = {}) => {
    const state = get();
    if (!force && state.plans.length > 0) {
      return state.plans;
    }
    if (inFlightPlans && !force) {
      return inFlightPlans;
    }

    set({ plansLoading: true, plansError: null });
    inFlightPlans = SubscriptionService.getAvailablePlans()
      .then((plans) => {
        const list = Array.isArray(plans) ? plans : [];
        set({ plans: list, plansLoading: false, plansError: null });
        return list;
      })
      .catch((err) => {
        const normalized = normalizeError(err, 'Unable to load subscription plans.');
        set({ plansLoading: false, plansError: normalized });
        return [];
      })
      .finally(() => {
        inFlightPlans = null;
      });

    return inFlightPlans;
  },

  reset: () => {
    inFlightCurrent = null;
    inFlightPlans = null;
    set({
      data: null,
      loading: false,
      error: null,
      lastFetchedKey: null,
    });
  },

  hasFeature: (key) => {
    const data = get().data;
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
      if (PRO_DEFAULT_FEATURES.has(canonical) && plan.features?.[canonical] !== false) {
        return true;
      }
    }
    return false;
  },

  getLimit: (key) => {
    const data = get().data;
    const plan = data?.plan;
    const normCode = String(plan?.code || data?.subscription?.planCode || '').trim().toUpperCase();
    const raw = plan?.limits?.[key];
    if (typeof raw === 'number') {
      if (
        (normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) &&
        ['cataloguesPerMonth', 'quotationsPerMonth'].includes(key) &&
        raw === 0
      ) {
        return -1;
      }
      return raw;
    }
    if (
      (normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) &&
      ['cataloguesPerMonth', 'quotationsPerMonth'].includes(key)
    ) {
      return -1;
    }
    return 0;
  },

  getUsage: (key) => get().data?.usage?.[key] ?? 0,

  getUsageInfo: (key) => {
    const data = get().data;
    if (data?.usageDetails?.[key]) {
      return data.usageDetails[key];
    }
    const current = get().getUsage(key);
    const limit = get().getLimit(key);
    if (limit === -1) {
      return { current, limit: -1, remaining: null, percent: 0, status: 'unlimited' };
    }
    if (limit === 0) {
      return { current, limit: 0, remaining: 0, percent: 100, status: 'restricted' };
    }
    const remaining = Math.max(0, limit - current);
    const percent = Math.min(100, Math.round((current / limit) * 100));
    const status = current >= limit ? 'reached' : percent >= 80 ? 'approaching' : 'normal';
    return { current, limit, remaining, percent, status };
  },

  canAdd: (key) => {
    const limit = get().getLimit(key);
    if (limit === -1) return true;
    return get().getUsage(key) < limit;
  },

  getRequiredPlan: (featureKey) => {
    const canonical = FEATURE_ALIASES[featureKey] || featureKey;
    const fromBackend = get().data?.featureRequirements?.[canonical];
    if (fromBackend) return String(fromBackend).toUpperCase();

    const plans = [...(get().plans || [])].sort(
      (a, b) =>
        (PLAN_TIER_ORDER[String(a.code).toUpperCase()] || a.sortOrder || 99) -
        (PLAN_TIER_ORDER[String(b.code).toUpperCase()] || b.sortOrder || 99),
    );
    for (const p of plans) {
      if (p.features?.[canonical] === true) return String(p.code).toUpperCase();
    }
    if (
      ['enterpriseDashboard', 'productCatalogue', 'cataloguePdfExport', 'quotationManagement', 'quotationPdfExport', 'customDocumentTemplates', 'apiAccess'].includes(
        canonical,
      )
    ) {
      return 'ENTERPRISE';
    }
    return 'PRO';
  },

  getRequiredPlanForLimit: (limitKey, currentLimit = null) => {
    if (!limitKey) return null;
    const effLimit = currentLimit != null ? Number(currentLimit) : Number(get().getLimit(limitKey) ?? 0);
    const plans = [...(get().plans || [])].sort(
      (a, b) =>
        (PLAN_TIER_ORDER[String(a.code).toUpperCase()] || a.sortOrder || 99) -
        (PLAN_TIER_ORDER[String(b.code).toUpperCase()] || b.sortOrder || 99),
    );
    for (const p of plans) {
      const val = p.limits?.[limitKey];
      if (val === -1 || (typeof val === 'number' && val > effLimit)) {
        return String(p.code).toUpperCase();
      }
    }
    // Canonical fallback based on current plan hierarchy
    const curCode = String(get().data?.plan?.code || 'FREE').toUpperCase();
    if (curCode === 'FREE') return 'BASIC';
    if (curCode === 'BASIC') return 'PRO';
    return 'ENTERPRISE';
  },

  getPlanByCode: (code) => {
    if (!code) return null;
    const target = String(code).trim().toUpperCase();
    return (get().plans || []).find((p) => String(p.code).toUpperCase() === target) || null;
  },
}));

export default useSubscriptionStore;
