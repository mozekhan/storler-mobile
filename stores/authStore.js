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
        const stores = response.data?.data?.stores || [];
        await AsyncStorage.setItem("accessibleStores", JSON.stringify(stores)).catch(() => {});
        return stores;
      }
      return user?.assignedStores?.length > 0
        ? user.assignedStores
        : user?.storeId ? [user.storeId] : [];
    } catch (error) {
      console.warn(
        "[authStore] Failed to load stores:",
        error?.response?.status || error?.message || "Network Error",
      );
      try {
        const cached = await AsyncStorage.getItem("accessibleStores");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
      return user?.assignedStores?.length > 0
        ? user.assignedStores
        : user?.storeId ? [user.storeId] : [];
    }
  },

  setBusinesses: (businesses) =>
    set({ businesses: Array.isArray(businesses) ? businesses : [] }),

  setActiveBusiness: async (business) => {
    const prevBizId = get().activeBusiness?._id ? String(get().activeBusiness._id) : null;
    const nextBizId = business?._id ? String(business._id) : null;
    const currentStore = get().currentStore;
    const currentStoreBizId = currentStore?.businessId
      ? String(currentStore.businessId?._id || currentStore.businessId)
      : null;
    const businessChanged = prevBizId !== nextBizId || (nextBizId && currentStoreBizId && currentStoreBizId !== nextBizId);

    if (businessChanged) {
      // Clear stale storeId from previous business immediately so X-Store-Id never crosses business boundaries
      updateSessionCache({ businessId: nextBizId, storeId: null });
      await AsyncStorage.multiRemove(["currentStore", "accessibleStores"]).catch(() => {});
    } else {
      updateSessionCache({ businessId: nextBizId });
    }

    if (business) {
      await AsyncStorage.setItem("activeBusiness", JSON.stringify(business)).catch(() => {});
    } else {
      await AsyncStorage.removeItem("activeBusiness").catch(() => {});
    }

    set((state) => ({
      activeBusiness: business || null,
      ...(businessChanged ? { currentStore: null, accessibleStores: [] } : {}),
      storeVersion: state.storeVersion + 1,
    }));

    // Auto-resolve stores for the newly selected business and pick its default store
    const user = get().user;
    if (businessChanged && nextBizId && user) {
      const nextStores = await get().getAccessibleStores(user);
      const nextStore = nextStores[0] || null;
      if (nextStore?._id) {
        updateSessionCache({ storeId: nextStore._id });
        await AsyncStorage.setItem("currentStore", JSON.stringify(nextStore)).catch(() => {});
      }
      set((state) => ({
        accessibleStores: nextStores,
        currentStore: nextStore,
        storeVersion: state.storeVersion + 1,
      }));
    }
  },

  initialize: async () => {
    try {
      const pairs = await AsyncStorage.multiGet([
        "accessToken",
        "user",
        "currentStore",
        "activeBusiness",
        "accessibleStores",
      ]);
      const stored = Object.fromEntries(pairs);
      const token = stored.accessToken;
      const userData = stored.user;

      if (token && userData) {
        const user = JSON.parse(userData);
        let cachedStores = [];
        if (stored.accessibleStores) {
          try {
            const parsed = JSON.parse(stored.accessibleStores);
            if (Array.isArray(parsed)) cachedStores = parsed;
          } catch {}
        }
        if (cachedStores.length === 0) {
          cachedStores =
            user?.assignedStores?.length > 0
              ? user.assignedStores
              : user?.storeId
              ? [user.storeId]
              : [];
        }

        let currentStore = null;
        if (stored.currentStore) {
          try {
            currentStore = JSON.parse(stored.currentStore);
          } catch {}
        }
        if (!currentStore) {
          currentStore = user.currentStoreId || user.storeId || cachedStores[0] || null;
        }

        const activeBusiness = stored.activeBusiness ? JSON.parse(stored.activeBusiness) : null;

        // Validate that restored currentStore belongs to activeBusiness
        const activeBizId = activeBusiness?._id ? String(activeBusiness._id) : null;
        if (
          currentStore &&
          activeBizId &&
          currentStore.businessId &&
          String(currentStore.businessId?._id || currentStore.businessId) !== activeBizId
        ) {
          currentStore = cachedStores[0] || null;
          if (currentStore) {
            await AsyncStorage.setItem("currentStore", JSON.stringify(currentStore)).catch(() => {});
          } else {
            await AsyncStorage.removeItem("currentStore").catch(() => {});
          }
        }

        const resolvedStoreId = currentStore?._id || (typeof currentStore === "string" ? currentStore : null);
        updateSessionCache({
          accessToken: token,
          storeId: resolvedStoreId,
          businessId: activeBizId || user.currentBusinessId?._id || user.currentBusinessId || null,
        });

        // Unblock app startup immediately with cached session; refresh stores in background
        set({
          token,
          user,
          isAuthenticated: true,
          currentStore,
          accessibleStores: cachedStores,
          activeBusiness,
          isLoading: false,
        });

        // Background store sync (never blocks splash screen on slow/cold-starting server)
        get()
          .getAccessibleStores(user)
          .then(async (freshStores) => {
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
            if (Array.isArray(freshStores) && freshStores.length > 0) {
              const cur = get().currentStore;
              const curId = cur?._id || cur;
              const matched = freshStores.find((s) => String(s._id) === String(curId));
              const nextStore = matched || freshStores[0];
              if (nextStore?._id) {
                updateSessionCache({ storeId: nextStore._id });
                await AsyncStorage.setItem("currentStore", JSON.stringify(nextStore)).catch(() => {});
              }
              set({
                accessibleStores: freshStores,
                currentStore: nextStore,
              });
            }
          })
          .catch(() => {});
        return;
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

  setSession: async ({ user, accessToken, refreshToken = null, activeBusiness = null, currentStore = null }) => {
    const initialStoreId =
      currentStore?._id || currentStore || user?.currentStoreId?._id || user?.currentStoreId || user?.storeId?._id || user?.storeId || null;
    const initialBizId =
      activeBusiness?._id || user?.currentBusinessId?._id || user?.currentBusinessId || null;

    updateSessionCache({
      accessToken,
      storeId: initialStoreId,
      businessId: initialBizId,
    });

    if (accessToken) await AsyncStorage.setItem("accessToken", accessToken);
    if (refreshToken) await AsyncStorage.setItem("refreshToken", refreshToken);
    if (user) await AsyncStorage.setItem("user", JSON.stringify(user));
    if (activeBusiness) {
      await AsyncStorage.setItem("activeBusiness", JSON.stringify(activeBusiness));
    } else {
      await AsyncStorage.removeItem("activeBusiness");
    }
    if (currentStore) {
      await AsyncStorage.setItem("currentStore", JSON.stringify(currentStore));
    }

    set({
      user: user || null,
      token: accessToken || null,
      isAuthenticated: Boolean(accessToken && user),
      activeBusiness: activeBusiness || null,
      currentStore: currentStore || null,
      isLoading: false,
    });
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
      const activeBizId = get().activeBusiness?._id ? String(get().activeBusiness._id) : null;
      const existingStore = get().currentStore;
      const existingMatchesBiz =
        existingStore &&
        (!activeBizId ||
          !existingStore.businessId ||
          String(existingStore.businessId?._id || existingStore.businessId) === activeBizId);
      const currentStore = existingMatchesBiz
        ? existingStore
        : accessibleStores[0] || user.currentStoreId || user.storeId || null;

      if (currentStore?._id) {
        updateSessionCache({ storeId: currentStore._id });
        await AsyncStorage.setItem("currentStore", JSON.stringify(currentStore)).catch(() => {});
      }

      set({ user, currentStore, accessibleStores });
      return { success: true, user };
    } catch (error) {
      console.warn(
        "[authStore] Refresh user failed:",
        error?.response?.status || error?.message || "Unknown error",
      );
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
      const nextStoreId = store?._id || storeId;

      // Update session cache, AsyncStorage, AND Zustand currentStore BEFORE refreshUser()
      // so refreshUser() never reverts X-Store-Id back to the previous store.
      updateSessionCache({ storeId: nextStoreId });
      await AsyncStorage.setItem("currentStore", JSON.stringify(store));
      set((state) => ({
        currentStore: store,
        storeVersion: state.storeVersion + 1,
      }));

      // Re-sync user profile & invalidate pricing cache for the newly active store
      await get().refreshUser();
      try {
        const { usePricingStore } = require("./pricingStore");
        usePricingStore.getState().invalidate().catch(() => {});
      } catch (_) {}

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