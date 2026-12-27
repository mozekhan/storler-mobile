// services/purchaseService.js
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import api from './api';
import Constants from 'expo-constants';

/**
 * Unified subscription purchase interface.
 *
 * This is the ONLY file that imports react-native-purchases. If you later
 * migrate to direct native (expo-iap) or web checkout, only this file
 * changes — the UI (PlanScreen, SubscriptionScreen) stays the same.
 */

const RC_API_KEY_IOS = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
const RC_API_KEY_ANDROID = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

let initialized = false;

const ensureInitialized = async (appUserId) => {
  if (initialized) return;
  if (__DEV__) {
    await Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  }
  const apiKey = Platform.OS === 'ios' ? RC_API_KEY_IOS : RC_API_KEY_ANDROID;
  if (!apiKey) {
    throw new Error(
      'RevenueCat API key missing. Set EXPO_PUBLIC_REVENUECAT_IOS_KEY / EXPO_PUBLIC_REVENUECAT_ANDROID_KEY.',
    );
  }
  await Purchases.configure({ apiKey, appUserID: appUserId });
  initialized = true;
};

class PurchaseService {
  /**
   * Fetch available products (subscription plans).
   * Returns { products, plans } where products come from the store and
   * plans come from our /subscriptions/plans endpoint.
   */
  async getAvailableProducts(appUserId) {
    // Always fetch backend plans independently so the plans screen never blanks out
    // when RevenueCat keys are missing or store billing is temporarily unavailable.
    const plansPromise = api
      .get('/subscriptions/plans')
      .then((res) => (Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => []);

    let offerings = null;
    try {
      await ensureInitialized(appUserId);
      offerings = await Purchases.getOfferings();
    } catch (rcErr) {
      if (__DEV__) {
        console.warn('[PurchaseService] Store offerings unavailable:', rcErr?.message);
      }
    }

    const plans = await plansPromise;
    const current = offerings?.current;
    if (!current) {
      return { products: {}, plans, packages: [] };
    }

    const productMap = {};
    for (const pkg of current.availablePackages || []) {
      productMap[pkg.product.identifier] = {
        packageId: pkg.identifier,
        productId: pkg.product.identifier,
        title: pkg.product.title,
        priceString: pkg.product.priceString,
        price: pkg.product.price,
        currencyCode: pkg.product.currencyCode,
      };
    }

    return {
      products: productMap,
      plans,
      packages: current.availablePackages || [],
    };
  }

  /**
   * Initiate a purchase for the given package ID.
   * Accepts optional metadata { planCode, billingPeriod } so verify-purchase can validate.
   * Returns { success, subscription, plan, error? }.
   */
  async purchase(appUserId, packageId, metadata = {}) {
    try {
      await ensureInitialized(appUserId);

      const offerings = await Purchases.getOfferings();
      const pkg = offerings.current?.availablePackages?.find(
        (p) => p.identifier === packageId,
      );
      if (!pkg) {
        throw new Error('Package not found in current offering');
      }

      const { customerInfo } = await Purchases.purchasePackage(pkg);

      // Verify with our backend (RevenueCat's webhook should have already
      // processed the purchase; this call confirms and returns the resulting
      // Subscription record)
      const verifyRes = await api.post('/subscriptions/verify-purchase', {
        appUserId,
        planCode: metadata?.planCode || undefined,
        billingPeriod: metadata?.billingPeriod || undefined,
      });

      return {
        success: true,
        subscription: verifyRes.data.data.subscription,
        plan: verifyRes.data.data.plan,
        customerInfo,
      };
    } catch (error) {
      if (error?.userCancelled) {
        return { success: false, cancelled: true };
      }
      return {
        success: false,
        error:
          'We couldn’t confirm your payment. Your subscription has not been changed yet — you can safely try again.',
      };
    }
  }

  /**
   * Restore previously purchased subscriptions (required by Apple).
   */
  async restore(appUserId) {
    try {
      await ensureInitialized(appUserId);
      const { customerInfo } = await Purchases.restorePurchases();

      // Sync with backend
      await api.post('/subscriptions/verify-purchase', { appUserId });

      return { success: true, customerInfo };
    } catch (error) {
      return {
        success: false,
        error: 'We couldn’t restore your purchases right now. Please try again shortly.',
      };
    }
  }

  /**
   * Log out (on user logout).
   */
  async logout() {
    try {
      await Purchases.logOut();
      initialized = false;
    } catch {
      // Ignore — RC throws if not configured
    }
  }

  /**
   * Subscribe to customer info updates (for real-time entitlement sync).
   */
  addCustomerInfoListener(callback) {
    Purchases.addCustomerInfoUpdateListener(callback);
    return () => {
      // RC doesn't expose a remove method — the listener lives until logout
    };
  }
}

export default new PurchaseService();