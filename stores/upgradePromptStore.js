// stores/upgradePromptStore.js
import { create } from 'zustand';

/**
 * Global store driving the unified UpgradeModal across the Storler mobile app.
 * Triggered automatically by services/api.js on subscription 402/403 responses
 * and manually by frontend feature gates & usage limit guards.
 */
export const useUpgradePromptStore = create((set, get) => ({
  visible: false,
  code: 'FEATURE_NOT_INCLUDED',
  title: 'Upgrade Your Plan',
  message: 'This feature requires a higher Storler subscription plan.',
  feature: null,
  featureLabel: null,
  limitKey: null,
  benefits: [],
  requiredPlan: null,
  currentPlan: null,
  limit: null,
  current: null,
  returnTo: null,

  showUpgrade: (payload = {}) => {
    // Prevent duplicate stacked modal flashes if already open for the same code/feature
    const existing = get();
    const code = String(payload.code || payload.error || 'FEATURE_NOT_INCLUDED').toUpperCase();
    if (
      existing.visible &&
      existing.code === code &&
      existing.feature === (payload.feature || payload.featureKey || null)
    ) {
      return;
    }

    const defaultTitle =
      code === 'LIMIT_EXCEEDED' || code === 'QUOTA_EXCEEDED'
        ? 'Plan Limit Reached'
        : code === 'SUBSCRIPTION_EXPIRED' || code === 'SUBSCRIPTION_INACTIVE'
        ? 'Subscription Inactive'
        : payload.featureLabel
        ? `Unlock ${payload.featureLabel}`
        : 'Upgrade Required';

    set({
      visible: true,
      code,
      title: payload.title || defaultTitle,
      message:
        payload.message ||
        (code === 'SUBSCRIPTION_EXPIRED' || code === 'SUBSCRIPTION_INACTIVE'
          ? 'Your subscription has expired. Renew or upgrade your plan to continue creating and editing records.'
          : 'Your current subscription plan does not include this capability. Upgrade to unlock it.'),
      feature: payload.feature || payload.featureKey || null,
      featureLabel: payload.featureLabel || null,
      limitKey: payload.limitKey || null,
      benefits: Array.isArray(payload.benefits) ? payload.benefits : [],
      requiredPlan: payload.requiredPlan || null,
      currentPlan: payload.currentPlan || null,
      limit: payload.limit ?? null,
      current: payload.current ?? null,
      returnTo: payload.returnTo || null,
    });
  },

  hideUpgrade: () => set({ visible: false }),

  clearReturnTo: () => set({ returnTo: null }),
}));

export default useUpgradePromptStore;
