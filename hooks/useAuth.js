import useAuthStore from "../stores/authStore";

export const useAuth = () => {
  const {
    user,
    token,
    isLoading,
    isAuthenticated,
    currentStore,
    accessibleStores,
    activeBusiness,        // ✅ Phase 3
    storeVersion,
    login,
    logout,
    switchStore,
    refreshUser,
  } = useAuthStore();

  const effectiveRole = user?.effectiveBusinessRole || user?.role || null;
  const isOwnerRole =
    effectiveRole === "BUSINESS_OWNER" ||
    effectiveRole === "SUPER_ADMIN";

  const activePermissions =
    Array.isArray(user?.effectivePermissions) && user.effectivePermissions.length > 0
      ? user.effectivePermissions
      : Array.isArray(user?.permissions)
        ? user.permissions
        : [];

  return {
    user,
    token,
    isLoading,
    isAuthenticated,
    currentStore,
    accessibleStores,
    activeBusiness,        // ✅ Phase 3
    storeVersion,
    login,
    logout,
    switchStore,
    refreshUser,

    isBusinessOwner: isOwnerRole,
    isSuperAdmin: isOwnerRole,
    isAdmin: effectiveRole === "ADMIN",
    isSalesRole: ["SALES_MANAGER", "SALES_ATTENDANT"].includes(effectiveRole),
    isFinanceRole: ["FINANCE_MANAGER", "FINANCE_CASHIER"].includes(effectiveRole),
    isWarehouseRole: ["WAREHOUSE_MANAGER", "WAREHOUSE_STAFF"].includes(
      effectiveRole,
    ),
    can: (permission) => {
      if (!user) return false;
      if (isOwnerRole) return true;
      return activePermissions.includes(permission);
    },
    hasStoreAccess: (storeId) => {
      if (!user) return false;
      if (isOwnerRole) return true;
      if (user.storeId?.toString() === storeId?.toString()) return true;
      if (
        user.assignedStores?.some((s) => s.toString() === storeId?.toString())
      )
        return true;
      return false;
    },
  };
};

export default useAuth;
