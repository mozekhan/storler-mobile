import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api, { setOnSessionExpired, updateSessionCache, clearSessionCache } from "../services/api";

const authStore = (set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  currentStore: null,
  accessibleStores: [],
  businesses: [],
  activeBusiness: null,     // ✅ Phase 3
  storeVersion: 0,

  getAccessibleStores: async (user) => {
    try {
      const isOwnerOrAdmin = ["BUSINESS_OWNER", "SUPER_ADMIN", "ADMIN"].includes(user?.role);
      if (isOwnerOrAdmin) {
        const response = await api.get("/stores");
        return response.data?.data?.stores || [];
      }
      return user?.assignedStores?.length > 0
        ? user.assignedStores
        : user?.storeId ? [user.storeId] : [];
    } catch (error) {
      console.error("Failed to load stores:", error);
      return [];
    }
  },

  setBusinesses: (businesses) =>
    set({ businesses: Array.isArray(businesses) ? businesses : [] }),

  setActiveBusiness: async (business) => {
    updateSessionCache({ businessId: business?._id || null });
    if (business) {
      await AsyncStorage.setItem("activeBusiness", JSON.stringify(business)).catch(() => {});
    } else {
      await AsyncStorage.removeItem("activeBusiness").catch(() => {});
    }
    set((state) => ({
      activeBusiness: business || null,
      storeVersion: state.storeVersion + 1,
    }));
  },

  initialize: async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");
      const userData = await AsyncStorage.getItem("user");
      const currentStoreData = await AsyncStorage.getItem("currentStore");

      if (token && userData) {
        const user = JSON.parse(userData);
        const accessibleStores = await get().getAccessibleStores(user);

        // If the token expired during initialization, the API interceptor clears AsyncStorage.
        // Never mark the user authenticated with an invalidated token.
        const latestToken = await AsyncStorage.getItem("accessToken");
        if (!latestToken) {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            currentStore: null,
            accessibleStores: [],
            businesses: [],
            activeBusiness: null,
          });
          return;
        }

        let currentStore = null;
        if (currentStoreData) {
          currentStore = JSON.parse(currentStoreData);
        } else {
          currentStore = user.currentStoreId || user.storeId || accessibleStores[0] || null;
        }

        const activeBusinessData = await AsyncStorage.getItem("activeBusiness");
        const activeBusiness = activeBusinessData ? JSON.parse(activeBusinessData) : null;

        set({
          token: latestToken,
          user,
          isAuthenticated: true,
          currentStore,
          accessibleStores,
          activeBusiness,
        });
      }
    } catch (error) {
      console.error("Auth initialization error:", error);
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    try {
      const response = await api.post("/auth/login", { email, password });
      const { user, accessToken, refreshToken } = response.data.data;
      const activeBusiness = response.data.data.activeBusiness || null;

      // Persist tokens, user, and activeBusiness BEFORE fetching stores so the
      // request interceptor attaches the fresh Authorization & X-Business-Id headers.
      const initialStoreId = user.currentStoreId?._id || user.currentStoreId || user.storeId?._id || user.storeId || null;
      const initialBizId = activeBusiness?._id || user.currentBusinessId?._id || user.currentBusinessId || null;
      updateSessionCache({
        accessToken,
        storeId: initialStoreId,
        businessId: initialBizId,
      });

      await AsyncStorage.setItem("accessToken", accessToken);
      if (refreshToken) {
        await AsyncStorage.setItem("refreshToken", refreshToken);
      }
      await AsyncStorage.setItem("user", JSON.stringify(user));
      if (activeBusiness) {
        await AsyncStorage.setItem("activeBusiness", JSON.stringify(activeBusiness));
      }

      const accessibleStores = await get().getAccessibleStores(user);
      const currentStore = user.currentStoreId || user.storeId || accessibleStores[0] || null;
      const resolvedStoreId = currentStore?._id || currentStore || null;
      if (resolvedStoreId) {
        updateSessionCache({ storeId: resolvedStoreId });
      }

      if (currentStore) {
        await AsyncStorage.setItem("currentStore", JSON.stringify(currentStore));
      }

      set({
        user,
        token: accessToken,
        isAuthenticated: true,
        currentStore,
        accessibleStores,
        activeBusiness,
      });

      return { success: true, user, activeBusiness };

    } catch (error) {
      console.error("Login error:", error.response?.data || error);
      return {
        success: false,
        error: error.response?.data?.message || "Login failed",
      };
    }
  },

  logout: async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");
      if (token) {
        // Deactivate Expo push token BEFORE clearing auth credentials
        const { unregisterPushNotifications } = require("../services/pushNotificationService");
        await unregisterPushNotifications().catch(() => {});
        await api.post("/auth/logout");
      }
    } catch (error) {
      if (error?.response?.status !== 401) {
        console.warn("Logout note:", error?.message);
      }
    } finally {
      clearSessionCache();
      try {
        const useSubscriptionStore = require("./subscriptionStore").default;
        useSubscriptionStore.getState().reset();
      } catch (_) {}
      try {
        const purchaseService = require("../services/purchaseService").default;
        if (typeof purchaseService?.logout === "function") {
          await purchaseService.logout().catch(() => {});
        }
      } catch (_) {}
      await AsyncStorage.multiRemove([
        "accessToken",
        "refreshToken",
        "user",
        "currentStore",
        "activeBusiness",
      ]);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        currentStore: null,
        accessibleStores: [],
        businesses: [],
        activeBusiness: null,
        storeVersion: 0,
      });
    }
  },

  refreshUser: async () => {
    try {
      const response = await api.get("/users/me");
      const user = response.data.data;
      const accessibleStores = await get().getAccessibleStores(user);

      await AsyncStorage.setItem("user", JSON.stringify(user));
      const currentStore = get().currentStore || user.currentStoreId || user.storeId || null;

      set({ user, currentStore, accessibleStores });
      return { success: true, user };
    } catch (error) {
      console.error("Refresh user error:", error);
      return {
        success: false,
        error: error.response?.data?.message || "Failed to refresh user",
      };
    }
  },
  

  switchStore: async (storeId) => {
    try {
      const response = await api.post("/users/switch-store", { storeId });
      const { store } = response.data.data;

      updateSessionCache({ storeId: store?._id || storeId });
      await get().refreshUser();
      await AsyncStorage.setItem("currentStore", JSON.stringify(store));

      set((state) => ({
        currentStore: store,
        storeVersion: state.storeVersion + 1,
      }));

      return { success: true, store };
    } catch (error) {
      console.error("Switch store error:", error.response?.data || error);
      return {
        success: false,
        error: error.response?.data?.message || "Failed to switch store",
      };
    }
  },
});

const useAuthStore = create(authStore);

setOnSessionExpired(() => {
  useAuthStore.setState({
    user: null,
    token: null,
    isAuthenticated: false,
    currentStore: null,
    accessibleStores: [],
    businesses: [],
    activeBusiness: null,
    storeVersion: 0,
  });
});

export default useAuthStore;