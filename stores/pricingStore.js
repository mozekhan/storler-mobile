// stores/pricingStore.js
import { create } from 'zustand';
import PricingService from '../services/pricingService';

/**
 * Authoritative client store for Storler Universal Pricing Engine configuration.
 * Ensures settings, price lists, and customer groups propagate immediately across
 * POS, Product screens, Customers, Quotations, and Catalogues whenever updated
 * locally or broadcast via Socket.IO `pricing:updated`.
 */
export const usePricingStore = create((set, get) => ({
  settings: null,
  priceLists: [],
  customerGroups: [],
  configVersion: 0,
  revision: 0,
  storeId: null,
  lastSyncedAt: null,
  loading: false,
  error: null,

  fetchPricingConfig: async (storeId = null, { force = false } = {}) => {
    const state = get();
    const sameStore = String(state.storeId || '') === String(storeId || '');
    const isFresh = state.lastSyncedAt && Date.now() - state.lastSyncedAt < 15000;
    if (!force && sameStore && isFresh && state.settings) {
      return state.settings;
    }

    set({ loading: true, error: null });
    try {
      const [settings, priceLists, customerGroups] = await Promise.all([
        PricingService.getSettings(storeId).catch(() => null),
        PricingService.listPriceLists().catch(() => []),
        PricingService.listCustomerGroups().catch(() => []),
      ]);

      const nextVersion = Number(settings?.configVersion || 1);
      set((prev) => ({
        settings: settings || prev.settings,
        priceLists: Array.isArray(priceLists) ? priceLists : prev.priceLists,
        customerGroups: Array.isArray(customerGroups) ? customerGroups : prev.customerGroups,
        configVersion: nextVersion,
        revision: prev.revision + 1,
        storeId: storeId || null,
        lastSyncedAt: Date.now(),
        loading: false,
        error: null,
      }));
      return settings;
    } catch (err) {
      set({
        loading: false,
        error: err?.response?.data?.message || err?.message || 'Failed to load pricing settings',
      });
      return null;
    }
  },

  /**
   * Called after any pricing mutation (mobile save or Socket.IO `pricing:updated`)
   * to invalidate cached state and immediately pull the authoritative server config.
   */
  invalidate: async (meta = {}) => {
    const activeStoreId = meta.storeId || get().storeId || null;
    set((prev) => ({
      lastSyncedAt: null,
      revision: prev.revision + 1,
      configVersion: meta.configVersion ? Number(meta.configVersion) : prev.configVersion,
    }));
    return get().fetchPricingConfig(activeStoreId, { force: true });
  },

  reset: () =>
    set({
      settings: null,
      priceLists: [],
      customerGroups: [],
      configVersion: 0,
      revision: 0,
      storeId: null,
      lastSyncedAt: null,
      loading: false,
      error: null,
    }),
}));

export default usePricingStore;
