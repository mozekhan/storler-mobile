export const Roles = {
  BUSINESS_OWNER: 'BUSINESS_OWNER',
  SUPER_ADMIN: 'SUPER_ADMIN', // deprecated alias for BUSINESS_OWNER during migration
  ADMIN: 'ADMIN',
  SALES_MANAGER: 'SALES_MANAGER',
  SALES_ATTENDANT: 'SALES_ATTENDANT',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  FINANCE_CASHIER: 'FINANCE_CASHIER',
  WAREHOUSE_MANAGER: 'WAREHOUSE_MANAGER',
  WAREHOUSE_STAFF: 'WAREHOUSE_STAFF'
};

export const Permissions = {
  TRANSACTION_CREATE: 'transaction:create',
  TRANSACTION_READ_OWN: 'transaction:read:own',
  TRANSACTION_READ_ALL: 'transaction:read:all',
  TRANSACTION_UPDATE: 'transaction:update',
  TRANSACTION_DELETE: 'transaction:delete',
  PAYMENT_PROCESS: 'payment:process',
  PAYMENT_REFUND: 'payment:refund',
  INVENTORY_READ: 'inventory:read',
  INVENTORY_ADJUST: 'inventory:adjust',
  INVENTORY_RELEASE: 'inventory:release',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  AUDIT_READ: 'audit:read',
  REPORT_GENERATE: 'report:generate',
  REPORT_BUSINESS_READ: 'report:business:read',
  REPORT_SALES_READ: 'report:sales:read',
  REPORT_FINANCIAL_READ: 'report:financial:read',
  REPORT_PROFIT_READ: 'report:profit:read',
  REPORT_INVENTORY_READ: 'report:inventory:read',
  REPORT_PRODUCT_READ: 'report:product:read',
  REPORT_CUSTOMER_READ: 'report:customer:read',
  REPORT_EMPLOYEE_READ: 'report:employee:read',
  REPORT_STORE_READ: 'report:store:read',
  REPORT_PURCHASE_READ: 'report:purchase:read',
  REPORT_SUPPLIER_READ: 'report:supplier:read',
  REPORT_PAYMENT_READ: 'report:payment:read',
  REPORT_CREDIT_READ: 'report:credit:read',
  REPORT_AUDIT_READ: 'report:audit:read',
  REPORT_TAX_READ: 'report:tax:read',
  REPORT_BUDGET_READ: 'report:budget:read',
  REPORT_OPERATIONS_READ: 'report:operations:read',
  REPORT_FORECAST_READ: 'report:forecast:read',
  REPORT_AI_READ: 'report:ai:read',
  REPORT_EXPORT: 'report:export',
  STORE_MANAGE: 'store:manage',
  STORE_SWITCH: 'store:switch',
  STORE_VIEW_ALL: 'store:view:all',
  PRODUCT_STUDIO_USE: 'product_studio:use',
  PRODUCT_STUDIO_APPROVE: 'product_studio:approve',
  CATALOGUE_READ: 'catalogue:read',
  CATALOGUE_CREATE: 'catalogue:create',
  CATALOGUE_EXPORT: 'catalogue:export',
  CATALOGUE_MANAGE: 'catalogue:manage',
  QUOTATION_READ: 'quotation:read',
  QUOTATION_CREATE: 'quotation:create',
  QUOTATION_UPDATE: 'quotation:update',
  QUOTATION_SEND: 'quotation:send',
  QUOTATION_CONVERT: 'quotation:convert',
  QUOTATION_APPROVE: 'quotation:approve',
  QUOTATION_DELETE: 'quotation:delete',
  DOCUMENT_TEMPLATE_MANAGE: 'document_template:manage',
};

export const RolePermissions = {
  [Roles.BUSINESS_OWNER]: Object.values(Permissions),
  [Roles.SUPER_ADMIN]: Object.values(Permissions),
  [Roles.ADMIN]: [
    Permissions.TRANSACTION_READ_ALL,
    Permissions.USER_CREATE,
    Permissions.USER_UPDATE,
    Permissions.AUDIT_READ,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_BUSINESS_READ,
    Permissions.REPORT_SALES_READ,
    Permissions.REPORT_FINANCIAL_READ,
    Permissions.REPORT_PROFIT_READ,
    Permissions.REPORT_INVENTORY_READ,
    Permissions.REPORT_PRODUCT_READ,
    Permissions.REPORT_CUSTOMER_READ,
    Permissions.REPORT_EMPLOYEE_READ,
    Permissions.REPORT_STORE_READ,
    Permissions.REPORT_PURCHASE_READ,
    Permissions.REPORT_SUPPLIER_READ,
    Permissions.REPORT_PAYMENT_READ,
    Permissions.REPORT_CREDIT_READ,
    Permissions.REPORT_AUDIT_READ,
    Permissions.REPORT_TAX_READ,
    Permissions.REPORT_BUDGET_READ,
    Permissions.REPORT_OPERATIONS_READ,
    Permissions.REPORT_FORECAST_READ,
    Permissions.REPORT_AI_READ,
    Permissions.REPORT_EXPORT,
    Permissions.INVENTORY_READ,
    Permissions.INVENTORY_ADJUST,
    Permissions.STORE_MANAGE,
    Permissions.STORE_SWITCH,
    Permissions.PRODUCT_STUDIO_USE,
    Permissions.PRODUCT_STUDIO_APPROVE,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_CREATE,
    Permissions.CATALOGUE_EXPORT,
    Permissions.CATALOGUE_MANAGE,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_CREATE,
    Permissions.QUOTATION_UPDATE,
    Permissions.QUOTATION_SEND,
    Permissions.QUOTATION_CONVERT,
    Permissions.QUOTATION_APPROVE,
    Permissions.QUOTATION_DELETE,
    Permissions.DOCUMENT_TEMPLATE_MANAGE,
  ],
  [Roles.SALES_MANAGER]: [
    Permissions.TRANSACTION_CREATE,
    Permissions.TRANSACTION_READ_ALL,
    Permissions.INVENTORY_READ,
    Permissions.PRODUCT_STUDIO_USE,
    Permissions.PRODUCT_STUDIO_APPROVE,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_CREATE,
    Permissions.CATALOGUE_EXPORT,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_CREATE,
    Permissions.QUOTATION_UPDATE,
    Permissions.QUOTATION_SEND,
    Permissions.QUOTATION_CONVERT,
    Permissions.QUOTATION_APPROVE,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_SALES_READ,
    Permissions.REPORT_PRODUCT_READ,
    Permissions.REPORT_CUSTOMER_READ,
    Permissions.REPORT_EMPLOYEE_READ,
    Permissions.REPORT_CREDIT_READ,
    Permissions.REPORT_EXPORT,
  ],
  [Roles.SALES_ATTENDANT]: [
    Permissions.TRANSACTION_CREATE,
    Permissions.TRANSACTION_READ_OWN,
    Permissions.INVENTORY_READ,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_EXPORT,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_CREATE,
    Permissions.QUOTATION_UPDATE,
    Permissions.QUOTATION_SEND,
    Permissions.QUOTATION_CONVERT,
    Permissions.REPORT_SALES_READ,
  ],
  [Roles.FINANCE_MANAGER]: [
    Permissions.PAYMENT_PROCESS,
    Permissions.PAYMENT_REFUND,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_EXPORT,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_APPROVE,
    Permissions.QUOTATION_SEND,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_BUSINESS_READ,
    Permissions.REPORT_FINANCIAL_READ,
    Permissions.REPORT_PROFIT_READ,
    Permissions.REPORT_PAYMENT_READ,
    Permissions.REPORT_CREDIT_READ,
    Permissions.REPORT_TAX_READ,
    Permissions.REPORT_BUDGET_READ,
    Permissions.REPORT_PURCHASE_READ,
    Permissions.REPORT_SUPPLIER_READ,
    Permissions.REPORT_FORECAST_READ,
    Permissions.REPORT_AI_READ,
    Permissions.REPORT_EXPORT,
  ],
  [Roles.FINANCE_CASHIER]: [
    Permissions.PAYMENT_PROCESS,
    Permissions.REPORT_PAYMENT_READ,
    Permissions.REPORT_CREDIT_READ,
  ],
  [Roles.WAREHOUSE_MANAGER]: [
    Permissions.INVENTORY_READ,
    Permissions.INVENTORY_ADJUST,
    Permissions.INVENTORY_RELEASE,
    Permissions.PRODUCT_STUDIO_USE,
    Permissions.CATALOGUE_READ,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_INVENTORY_READ,
    Permissions.REPORT_PRODUCT_READ,
    Permissions.REPORT_PURCHASE_READ,
    Permissions.REPORT_SUPPLIER_READ,
    Permissions.REPORT_OPERATIONS_READ,
    Permissions.REPORT_EXPORT,
  ],
  [Roles.WAREHOUSE_STAFF]: [
    Permissions.INVENTORY_READ,
    Permissions.INVENTORY_RELEASE,
    Permissions.REPORT_OPERATIONS_READ,
  ],
};

export const RoleHierarchy = {
  [Roles.BUSINESS_OWNER]: 10,
  [Roles.SUPER_ADMIN]: 10,
  [Roles.ADMIN]: 8,
  [Roles.SALES_MANAGER]: 6,
  [Roles.FINANCE_MANAGER]: 6,
  [Roles.WAREHOUSE_MANAGER]: 6,
  [Roles.SALES_ATTENDANT]: 4,
  [Roles.FINANCE_CASHIER]: 4,
  [Roles.WAREHOUSE_STAFF]: 4,
};

export const RoleLabels = {
  [Roles.BUSINESS_OWNER]: 'Business Owner',
  [Roles.SUPER_ADMIN]: 'Business Owner',
  [Roles.ADMIN]: 'Admin',
  [Roles.SALES_MANAGER]: 'Sales Manager',
  [Roles.SALES_ATTENDANT]: 'Sales Attendant',
  [Roles.FINANCE_MANAGER]: 'Finance Manager',
  [Roles.FINANCE_CASHIER]: 'Finance Cashier',
  [Roles.WAREHOUSE_MANAGER]: 'Warehouse Manager',
  [Roles.WAREHOUSE_STAFF]: 'Warehouse Staff',
};

export const RoleColors = {
  [Roles.BUSINESS_OWNER]: '#8B5CF6',
  [Roles.SUPER_ADMIN]: '#8B5CF6',
  [Roles.ADMIN]: '#3B82F6',
  [Roles.SALES_MANAGER]: '#22C55E',
  [Roles.SALES_ATTENDANT]: '#14B8A6',
  [Roles.FINANCE_MANAGER]: '#8B5CF6',
  [Roles.FINANCE_CASHIER]: '#06B6D4',
  [Roles.WAREHOUSE_MANAGER]: '#F59E0B',
  [Roles.WAREHOUSE_STAFF]: '#FCD34D',
};

export const hasPermission = (userRole, permission) => {
  if (userRole === Roles.BUSINESS_OWNER || userRole === Roles.SUPER_ADMIN) return true;
  const permissions = RolePermissions[userRole] || [];
  return permissions.includes(permission);
};

export const hasAnyPermission = (userRole, permissionList) => {
  if (userRole === Roles.BUSINESS_OWNER || userRole === Roles.SUPER_ADMIN) return true;
  const permissions = RolePermissions[userRole] || [];
  return permissionList.some(p => permissions.includes(p));
};

export const hasAllPermissions = (userRole, permissionList) => {
  if (userRole === Roles.BUSINESS_OWNER || userRole === Roles.SUPER_ADMIN) return true;
  const permissions = RolePermissions[userRole] || [];
  return permissionList.every(p => permissions.includes(p));
};

export const getAllowedRolesToCreate = (creatorRole) => {
  const roleHierarchy = {
    [Roles.BUSINESS_OWNER]: [
      Roles.BUSINESS_OWNER,
      Roles.ADMIN,
      Roles.SALES_MANAGER,
      Roles.SALES_ATTENDANT,
      Roles.FINANCE_MANAGER,
      Roles.FINANCE_CASHIER,
      Roles.WAREHOUSE_MANAGER,
      Roles.WAREHOUSE_STAFF,
    ],
    [Roles.SUPER_ADMIN]: [
      Roles.BUSINESS_OWNER,
      Roles.SUPER_ADMIN,
      Roles.ADMIN,
      Roles.SALES_MANAGER,
      Roles.SALES_ATTENDANT,
      Roles.FINANCE_MANAGER,
      Roles.FINANCE_CASHIER,
      Roles.WAREHOUSE_MANAGER,
      Roles.WAREHOUSE_STAFF,
    ],
    [Roles.ADMIN]: [
      Roles.SALES_MANAGER,
      Roles.SALES_ATTENDANT,
      Roles.FINANCE_MANAGER,
      Roles.FINANCE_CASHIER,
      Roles.WAREHOUSE_MANAGER,
      Roles.WAREHOUSE_STAFF,
    ],
    [Roles.SALES_MANAGER]: [Roles.SALES_ATTENDANT],
    [Roles.FINANCE_MANAGER]: [Roles.FINANCE_CASHIER],
    [Roles.WAREHOUSE_MANAGER]: [Roles.WAREHOUSE_STAFF],
  };
  return roleHierarchy[creatorRole] || [];
};

export const canCreateRole = (creatorRole, targetRole) => {
  const allowed = getAllowedRolesToCreate(creatorRole);
  return allowed.includes(targetRole);
};

export const getStoreAccessLevel = (user) => {
  if (!user) return 'NONE';
  if (user.role === Roles.SUPER_ADMIN) return 'ALL';
  if (user.assignedStores && user.assignedStores.length > 0) return 'MULTIPLE';
  if (user.storeId) return 'SINGLE';
  return 'NONE';
};

export default {
  Roles,
  Permissions,
  RolePermissions,
  RoleHierarchy,
  RoleLabels,
  RoleColors,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getAllowedRolesToCreate,
  canCreateRole,
  getStoreAccessLevel,
};