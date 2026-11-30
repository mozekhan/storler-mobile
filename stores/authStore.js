import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api, { setOnSessionExpired } from "../services/api";

const authStore = (set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  currentStore: null,
  accessibleStores: [],
  activeBusiness: null,     // ✅ Phase 3
  storeVersion: 0,

  getAccessibleStores: async (user) => {
    try {
      if (user?.role === "SUPER_ADMIN") {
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

  initialize: async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");
      const userData = await AsyncStorage.getItem("user");
      const currentStoreData = await AsyncStorage.getItem("currentStore");

      if (token && userData) {
        const user = JSON.parse(userData);
        const accessibleStores = await get().getAccessibleStores(user);

        // If a 401 cleared the session during store loading, don't restore stale auth state
        const stillValidToken = await AsyncStorage.getItem("accessToken");
        if (!stillValidToken) {
          return;
        }

        let currentStore = null;
        if (currentStoreData) {
          currentStore = JSON.parse(currentStoreData);
        } else {
          currentStore = user.currentStoreId || user.storeId || null;
        }

        const activeBusinessData = await AsyncStorage.getItem("activeBusiness");
        const activeBusiness = activeBusinessData ? JSON.parse(activeBusinessData) : null;

        set({
          token: stillValidToken,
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

  setSession: async ({ user, accessToken, refreshToken, activeBusiness = null }) => {
    const resolvedBusiness =
      activeBusiness ||
      (user?.currentBusinessId ? { _id: user.currentBusinessId } : null);

    await AsyncStorage.setItem("accessToken", accessToken);
    if (refreshToken) {
      await AsyncStorage.setItem("refreshToken", refreshToken);
    }
    await AsyncStorage.setItem("user", JSON.stringify(user));
    if (resolvedBusiness) {
      await AsyncStorage.setItem("activeBusiness", JSON.stringify(resolvedBusiness));
    }

    const accessibleStores = await get().getAccessibleStores(user);
    const currentStore = user?.currentStoreId || user?.storeId || accessibleStores[0] || null;

    if (currentStore) {
      await AsyncStorage.setItem("currentStore", JSON.stringify(currentStore));
    }

    set({
      user,
      token: accessToken,
      isAuthenticated: true,
      currentStore,
      accessibleStores,
      activeBusiness: resolvedBusiness,
    });
  },

  login: async (email, password) => {
    try {
      const response = await api.post("/auth/login", { email, password });
      const { user, accessToken, refreshToken, activeBusiness = null } = response.data.data;

      await get().setSession({ user, accessToken, refreshToken, activeBusiness });

      return { success: true, user, activeBusiness };

    } catch (error) {
      console.error("Login error:", error.response?.data || error);
      return {
        success: false,
        error: error.response?.data?.message || "Login failed",
      };
    }
  },

  clearSession: async () => {
    await AsyncStorage.multiRemove(["accessToken", "refreshToken", "user", "currentStore", "activeBusiness"]);
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      currentStore: null,
      accessibleStores: [],
      activeBusiness: null,
      storeVersion: 0,
    });
  },

  logout: async () => {
    try {
      const refreshToken = await AsyncStorage.getItem("refreshToken");
      await api.post("/auth/logout", refreshToken ? { refreshToken } : {});
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      await get().clearSession();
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
  useAuthStore.getState().clearSession();
});

export default useAuthStore;