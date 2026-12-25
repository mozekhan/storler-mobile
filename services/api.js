
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import { Platform } from "react-native";

const DEVICE_ID_KEY = "storler_persistent_device_id";
let cachedDeviceId = null;

async function getPersistentDeviceId() {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    let existing = await SecureStore.getItemAsync(DEVICE_ID_KEY).catch(() => null);
    if (!existing) {
      existing = await AsyncStorage.getItem(DEVICE_ID_KEY).catch(() => null);
    }
    if (!existing) {
      existing = Crypto.randomUUID();
      await SecureStore.setItemAsync(DEVICE_ID_KEY, existing).catch(() => {});
      await AsyncStorage.setItem(DEVICE_ID_KEY, existing).catch(() => {});
    }
    cachedDeviceId = existing;
    return existing;
  } catch {
    return null;
  }
}


const PROD_API_URL = "https://storler-server.onrender.com/api";

const isLocalOrPrivateHttpUrl = (url) =>
  /^http:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
    String(url || "").trim()
  );

const resolveApiUrl = () => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) {
    // Prevent non-dev (preview / production) APKs from accidentally using a baked-in LAN IP
    if (!__DEV__ && isLocalOrPrivateHttpUrl(fromEnv)) {
      return PROD_API_URL;
    }
    return fromEnv;
  }

  // Dev fallback: allow a LAN dev server to be pointed at via env
  if (__DEV__) {
    const devUrl = process.env.EXPO_PUBLIC_API_URL_DEV?.trim();
    if (devUrl) return devUrl;
    return PROD_API_URL;
  }

  return PROD_API_URL;
};

const API_URL = resolveApiUrl();

const api = axios.create({
  baseURL: API_URL,
  // 65s timeout accommodates Render cold starts in both dev and preview/prod builds
  timeout: 65000,
  headers: {
    "Content-Type": "application/json",
  },
});

// In-memory session cache eliminates 3 sequential AsyncStorage bridge reads on EVERY HTTP request
const sessionCache = {
  hydrated: false,
  accessToken: null,
  storeId: null,
  businessId: null,
};

let hydratePromise = null;

async function ensureSessionHydrated() {
  if (sessionCache.hydrated) return;
  if (!hydratePromise) {
    hydratePromise = (async () => {
      try {
        const pairs = await AsyncStorage.multiGet([
          "accessToken",
          "user",
          "activeBusiness",
          "currentStore",
        ]);
        const map = Object.fromEntries(pairs);
        sessionCache.accessToken = map.accessToken || null;

        let storeId = null;
        if (map.currentStore) {
          try {
            const st = JSON.parse(map.currentStore);
            storeId = st?._id || st || null;
          } catch {}
        }
        let user = null;
        if (map.user) {
          try {
            user = JSON.parse(map.user);
          } catch {}
        }
        if (!storeId && user) {
          storeId = user.currentStoreId?._id || user.currentStoreId || user.storeId?._id || user.storeId || null;
        }
        sessionCache.storeId = storeId ? String(storeId) : null;

        let bizId = null;
        if (map.activeBusiness) {
          try {
            const biz = JSON.parse(map.activeBusiness);
            bizId = biz?._id || null;
          } catch {}
        }
        if (!bizId && user) {
          bizId = user.currentBusinessId?._id || user.currentBusinessId || null;
        }
        sessionCache.businessId = bizId ? String(bizId) : null;
      } finally {
        sessionCache.hydrated = true;
        hydratePromise = null;
      }
    })();
  }
  await hydratePromise;
}

export const updateSessionCache = ({ accessToken, storeId, businessId } = {}) => {
  sessionCache.hydrated = true;
  if (accessToken !== undefined) sessionCache.accessToken = accessToken || null;
  if (storeId !== undefined) sessionCache.storeId = storeId ? String(storeId) : null;
  if (businessId !== undefined) sessionCache.businessId = businessId ? String(businessId) : null;
};

export const clearSessionCache = () => {
  sessionCache.hydrated = true;
  sessionCache.accessToken = null;
  sessionCache.storeId = null;
  sessionCache.businessId = null;
};

// Request interceptor - add token and store context from O(1) memory cache
api.interceptors.request.use(
  async (config) => {
    if (!sessionCache.hydrated) {
      await ensureSessionHydrated();
    }

    if (sessionCache.accessToken) {
      config.headers.Authorization = `Bearer ${sessionCache.accessToken}`;
    }

    // ── Skip business/store headers on onboarding/meta routes ──
    const url = config.url || '';
    const isBusinessRoute = /^\/businesses(\/|$)/.test(url);
    const isAuthRoute = /^\/auth(\/|$)/.test(url);
    const isEnterpriseBusinesses = url === '/enterprise/businesses';
    const isEnterpriseSwitch = url === '/enterprise/switch-business';

    // Attach device recognition & client source headers on auth routes only,
    // sanitized to printable ASCII so non-ASCII device names never fail XHR/OkHttp.
    if (isAuthRoute) {
      const deviceId = await getPersistentDeviceId();
      if (deviceId) {
        config.headers["X-Device-Id"] = deviceId;
      }
      config.headers["X-Device-Platform"] = Platform.OS;
      const rawName = String(Device.modelName || Device.deviceName || Platform.OS);
      const safeName = rawName.replace(/[^\x20-\x7E]/g, '').trim() || Platform.OS;
      config.headers["X-Device-Name"] = safeName.slice(0, 80);
      config.headers["X-Client-Source"] = "mobile";
    }
    const skipContext = isBusinessRoute || isAuthRoute || isEnterpriseBusinesses || isEnterpriseSwitch;

    if (!skipContext) {
      if (sessionCache.storeId && !config.headers["X-Store-Id"]) {
        config.headers["X-Store-Id"] = sessionCache.storeId;
      }
      if (sessionCache.businessId && !config.headers["X-Business-Id"]) {
        config.headers["X-Business-Id"] = sessionCache.businessId;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let onSessionExpiredCallback = null;

export const setOnSessionExpired = (cb) => {
  onSessionExpiredCallback = cb;
};

const clearAuthAndNotify = async () => {
  clearSessionCache();
  await AsyncStorage.multiRemove([
    "accessToken",
    "refreshToken",
    "user",
    "currentStore",
    "activeBusiness",
  ]);
  if (typeof onSessionExpiredCallback === "function") {
    onSessionExpiredCallback();
  }
};

let refreshPromise = null;

// Response interceptor - handle transient cold-start retries & token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Auto-retry once on transient Render cold-start 502/503/504 or timeout for safe requests
    const respStatus = error.response?.status;
    const isColdStartTransient =
      error.code === "ECONNABORTED" ||
      respStatus === 502 ||
      respStatus === 503 ||
      respStatus === 504;
    const method = String(originalRequest?.method || "get").toLowerCase();
    const isSafeToRetry =
      method === "get" || originalRequest?.url?.includes("/auth/login");

    if (
      originalRequest &&
      !originalRequest._coldStartRetried &&
      isColdStartTransient &&
      isSafeToRetry
    ) {
      originalRequest._coldStartRetried = true;
      await new Promise((r) => setTimeout(r, 1500));
      return api(originalRequest);
    }

    const isAuthRoute =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/register") ||
      originalRequest?.url?.includes("/auth/refresh") ||
      originalRequest?.url?.includes("/auth/logout");

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRoute) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = await AsyncStorage.getItem("refreshToken");
            if (!refreshToken) {
              await clearAuthAndNotify();
              return null;
            }
            const response = await axios.post(`${API_URL}/auth/refresh`, {
              refreshToken,
            });
            const { accessToken, refreshToken: newRefreshToken } = response.data?.data || {};
            if (!accessToken) {
              await clearAuthAndNotify();
              return null;
            }
            await AsyncStorage.setItem("accessToken", accessToken);
            updateSessionCache({ accessToken });
            if (newRefreshToken) {
              await AsyncStorage.setItem("refreshToken", newRefreshToken);
            }
            return accessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }

        const newAccessToken = await refreshPromise;
        if (!newAccessToken) {
          return Promise.reject(error);
        }

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        await clearAuthAndNotify();
        return Promise.reject(refreshError);
      }
    }

    // Trigger unified UpgradeModal on any subscription/plan entitlement 402/403 block
    const status = error.response?.status;
    const errData = error.response?.data || {};
    const errCode = String(errData.code || errData.error || '').toUpperCase();
    const UPGRADE_CODES = [
      'FEATURE_NOT_INCLUDED',
      'FEATURE_NOT_AVAILABLE',
      'LIMIT_EXCEEDED',
      'SUBSCRIPTION_EXPIRED',
      'SUBSCRIPTION_INACTIVE',
      'NO_SUBSCRIPTION',
      'PLAN_UPGRADE_REQUIRED',
      'QUOTA_EXCEEDED',
    ];
    if (
      (status === 402 || status === 403) &&
      (UPGRADE_CODES.includes(errCode) || errData.category === 'SUBSCRIPTION')
    ) {
      try {
        const useUpgradePromptStore = require('../stores/upgradePromptStore').default;
        const details = errData.details || {};
        useUpgradePromptStore.getState().showUpgrade({
          code: errCode || 'PLAN_UPGRADE_REQUIRED',
          message: errData.message,
          feature: details.featureKey || errData.feature || details.feature || null,
          featureLabel: details.featureLabel || null,
          limitKey: details.limitKey || null,
          requiredPlan: details.requiredPlan || errData.requiredPlan || null,
          currentPlan: details.currentPlan || errData.currentPlan || null,
          limit: details.limit ?? errData.limit ?? null,
          current: details.currentUsage ?? details.current ?? errData.current ?? null,
        });
        // Mark error so calling screens don't fire a redundant Alert.alert behind the modal
        error.handledByUpgradeModal = true;
      } catch (_) {}
    }

    return Promise.reject(error);
  }
);

export default api;