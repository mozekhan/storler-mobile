
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";


const resolveApiUrl = () => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv;

  // Dev fallback: allow a LAN dev server to be pointed at via env
  if (__DEV__) {
    const devUrl = process.env.EXPO_PUBLIC_API_URL_DEV;
    if (devUrl) return devUrl;
    // Default dev fallback — physical device needs the LAN IP
    return 'http://10.73.93.73:5000/api';
  }

  // Production fallback (used only if EXPO_PUBLIC_API_URL is not set)
  return 'https://store-management-server-j1us.onrender.com/api';
};

const API_URL = resolveApiUrl();

const api = axios.create({
  baseURL: API_URL,
  // 60s for dev (Render free tier cold start can exceed 30s);
  // 20s for prod (real infra responds much faster).
  timeout: __DEV__ ? 60000 : 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - add token and store context
// services/api.js — request interceptor
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // ── Skip business/store headers on onboarding/meta routes ──
    const url = config.url || '';
    const isBusinessRoute = /^\/businesses(\/|$)/.test(url);
    const isAuthRoute = /^\/auth(\/|$)/.test(url);
    const isEnterpriseBusinesses = url === '/enterprise/businesses';
    const isEnterpriseSwitch = url === '/enterprise/switch-business';
    const skipContext = isBusinessRoute || isAuthRoute || isEnterpriseBusinesses || isEnterpriseSwitch;

    if (!skipContext) {
      const userStr = await AsyncStorage.getItem("user");
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          const storeId = user.currentStoreId?._id || user.currentStoreId || user.storeId?._id || user.storeId;
          if (storeId) config.headers["X-Store-Id"] = String(storeId);
        } catch {}
      }

      let businessIdSet = false;
      const activeBusiness = await AsyncStorage.getItem("activeBusiness");
      if (activeBusiness) {
        try {
          const biz = JSON.parse(activeBusiness);
          if (biz?._id) {
            config.headers["X-Business-Id"] = String(biz._id);
            businessIdSet = true;
          }
        } catch {}
      }

      if (!businessIdSet && userStr) {
        try {
          const user = JSON.parse(userStr);
          const fallbackBizId = user.currentBusinessId?._id || user.currentBusinessId;
          if (fallbackBizId) {
            config.headers["X-Business-Id"] = String(fallbackBizId);
          }
        } catch {}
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

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRoute =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/register") ||
      originalRequest?.url?.includes("/auth/refresh");

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRoute) {
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem("refreshToken");
        if (!refreshToken) {
          await clearAuthAndNotify();
          return Promise.reject(error);
        }

        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken, refreshToken: newRefreshToken } = response.data.data || {};
        if (!accessToken) {
          await clearAuthAndNotify();
          return Promise.reject(error);
        }

        await AsyncStorage.setItem("accessToken", accessToken);
        if (newRefreshToken) {
          await AsyncStorage.setItem("refreshToken", newRefreshToken);
        }

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        console.log("Refresh token failed. Logging out user...");
        await clearAuthAndNotify();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;