export const Roles = {
  BUSINESS_OWNER: 'BUSINESS_OWNER',
  SUPER_ADMIN: 'SUPER_ADMIN', // deprecated alias for BUSINESS_OWNER during migration
  ADMIN: 'ADMIN',
  SALES_MANAGER: 'SALES_MANAGER',
  SALES_ATTENDANT: 'SALES_ATTENDANT',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  FINANCE_CASHIER: 'FINANCE_CASHIER',
  WAREHOUSE_MANAGER: 'WAREHOUSE_MANAGER',
  WAREHOUSE_STAFF: 'WAREHOUSE_STAFF',
};

export const Permissions = {
  // Transactions
  TRANSACTION_CREATE: 'transaction:create',
  TRANSACTION_READ_OWN: 'transaction:read:own',
  TRANSACTION_READ_ALL: 'transaction:read:all',
  TRANSACTION_UPDATE: 'transaction:update',
  TRANSACTION_DELETE: 'transaction:delete',
  // Payments
  PAYMENT_PROCESS: 'payment:process',
  PAYMENT_REFUND: 'payment:refund',
  // Inventory
  INVENTORY_READ: 'inventory:read',
  INVENTORY_ADJUST: 'inventory:adjust',
  INVENTORY_RELEASE: 'inventory:release',
  // Products
  PRODUCT_READ: 'product:read',
  PRODUCT_CREATE: 'product:create',
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_DELETE: 'product:delete',
  // Staff / Users
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  // Audit
  AUDIT_READ: 'audit:read',
  // Customers / Suppliers / Purchases / Expenses / Accounting / Returns
  CUSTOMER_READ: 'customer:read',
  CUSTOMER_MANAGE: 'customer:manage',
  SUPPLIER_READ: 'supplier:read',
  SUPPLIER_MANAGE: 'supplier:manage',
  PURCHASE_READ: 'purchase:read',
  PURCHASE_CREATE: 'purchase:create',
  PURCHASE_MANAGE: 'purchase:manage',
  EXPENSE_READ: 'expense:read',
  EXPENSE_MANAGE: 'expense:manage',
  ACCOUNTING_READ: 'accounting:read',
  ACCOUNTING_MANAGE: 'accounting:manage',
  RETURN_PROCESS: 'return:process',
  // Pricing Engine
  PRICING_READ: 'pricing:read',
  PRICING_CREATE: 'pricing:create',
  PRICING_UPDATE: 'pricing:update',
  PRICING_DELETE: 'pricing:delete',
  PRICING_OVERRIDE: 'pricing:override',
  PRICING_APPROVE: 'pricing:approve',
  PRICING_VIEW_COST: 'pricing:view_cost',
  PRICING_MANAGE_PRICE_LISTS: 'pricing:manage_price_lists',
  PRICING_MANAGE_RULES: 'pricing:manage_rules',
  PRICING_MANAGE_SETTINGS: 'pricing:manage_settings',
  PRICING_MANAGE_PROMOTIONS: 'pricing:manage_promotions',
  PRICING_MANAGE_CUSTOMER_AGREEMENTS: 'pricing:manage_customer_agreements',
  // Reports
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
  REPORT_SCHEDULE: 'report:schedule',
  REPORT_SHARE: 'report:share',
  // Stores
  STORE_MANAGE: 'store:manage',
  STORE_SWITCH: 'store:switch',
  STORE_VIEW_ALL: 'store:view:all',
  // Product Studio & Documents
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
  // Notifications
  NOTIFICATION_READ: 'notification:read',
  NOTIFICATION_MANAGE_PREFERENCES: 'notification:manage_preferences',
  NOTIFICATION_MANAGE_BUSINESS_SETTINGS: 'notification:manage_business_settings',
  NOTIFICATION_SEND: 'notification:send',
  NOTIFICATION_VIEW_DELIVERY_LOGS: 'notification:view_delivery_logs',
  NOTIFICATION_ACKNOWLEDGE: 'notification:acknowledge',
};

const ALL_PERMS = Object.values(Permissions);

export const RolePermissions = {
  [Roles.BUSINESS_OWNER]: ALL_PERMS,
  [Roles.SUPER_ADMIN]: ALL_PERMS,
  [Roles.ADMIN]: ALL_PERMS.filter(
    (p) => p !== Permissions.TRANSACTION_DELETE && p !== Permissions.STORE_VIEW_ALL,
  ),
  [Roles.SALES_MANAGER]: [
    Permissions.TRANSACTION_CREATE,
    Permissions.TRANSACTION_READ_ALL,
    Permissions.INVENTORY_READ,
    Permissions.PRODUCT_READ,
    Permissions.CUSTOMER_READ,
    Permissions.CUSTOMER_MANAGE,
    Permissions.RETURN_PROCESS,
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
    Permissions.PRICING_READ,
    Permissions.PRICING_CREATE,
    Permissions.PRICING_UPDATE,
    Permissions.PRICING_OVERRIDE,
    Permissions.PRICING_APPROVE,
    Permissions.PRICING_MANAGE_PRICE_LISTS,
    Permissions.PRICING_MANAGE_RULES,
    Permissions.PRICING_MANAGE_SETTINGS,
    Permissions.PRICING_MANAGE_PROMOTIONS,
    Permissions.PRICING_MANAGE_CUSTOMER_AGREEMENTS,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_SALES_READ,
    Permissions.REPORT_PRODUCT_READ,
    Permissions.REPORT_CUSTOMER_READ,
    Permissions.REPORT_EMPLOYEE_READ,
    Permissions.REPORT_CREDIT_READ,
    Permissions.REPORT_EXPORT,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_SEND,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
  ],
  [Roles.SALES_ATTENDANT]: [
    Permissions.TRANSACTION_CREATE,
    Permissions.TRANSACTION_READ_OWN,
    Permissions.INVENTORY_READ,
    Permissions.PRODUCT_READ,
    Permissions.CUSTOMER_READ,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_EXPORT,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_CREATE,
    Permissions.QUOTATION_UPDATE,
    Permissions.QUOTATION_SEND,
    Permissions.QUOTATION_CONVERT,
    Permissions.PRICING_READ,
    Permissions.REPORT_SALES_READ,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
  ],
  [Roles.FINANCE_MANAGER]: [
    Permissions.TRANSACTION_READ_ALL,
    Permissions.PAYMENT_PROCESS,
    Permissions.PAYMENT_REFUND,
    Permissions.CUSTOMER_READ,
    Permissions.SUPPLIER_READ,
    Permissions.PURCHASE_READ,
    Permissions.EXPENSE_READ,
    Permissions.EXPENSE_MANAGE,
    Permissions.ACCOUNTING_READ,
    Permissions.ACCOUNTING_MANAGE,
    Permissions.RETURN_PROCESS,
    Permissions.CATALOGUE_READ,
    Permissions.CATALOGUE_EXPORT,
    Permissions.QUOTATION_READ,
    Permissions.QUOTATION_APPROVE,
    Permissions.QUOTATION_SEND,
    Permissions.PRICING_READ,
    Permissions.PRICING_CREATE,
    Permissions.PRICING_UPDATE,
    Permissions.PRICING_OVERRIDE,
    Permissions.PRICING_APPROVE,
    Permissions.PRICING_VIEW_COST,
    Permissions.PRICING_MANAGE_SETTINGS,
    Permissions.PRICING_MANAGE_PROMOTIONS,
    Permissions.PRICING_MANAGE_CUSTOMER_AGREEMENTS,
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
    Permissions.REPORT_SCHEDULE,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_VIEW_DELIVERY_LOGS,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
  ],
  [Roles.FINANCE_CASHIER]: [
    Permissions.TRANSACTION_READ_ALL,
    Permissions.PAYMENT_PROCESS,
    Permissions.CUSTOMER_READ,
    Permissions.PRICING_READ,
    Permissions.REPORT_PAYMENT_READ,
    Permissions.REPORT_CREDIT_READ,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
  ],
  [Roles.WAREHOUSE_MANAGER]: [
    Permissions.TRANSACTION_READ_ALL,
    Permissions.INVENTORY_READ,
    Permissions.INVENTORY_ADJUST,
    Permissions.INVENTORY_RELEASE,
    Permissions.PRODUCT_READ,
    Permissions.PRODUCT_STUDIO_USE,
    Permissions.SUPPLIER_READ,
    Permissions.SUPPLIER_MANAGE,
    Permissions.PURCHASE_READ,
    Permissions.PURCHASE_CREATE,
    Permissions.PURCHASE_MANAGE,
    Permissions.RETURN_PROCESS,
    Permissions.CATALOGUE_READ,
    Permissions.PRICING_READ,
    Permissions.PRICING_VIEW_COST,
    Permissions.REPORT_GENERATE,
    Permissions.REPORT_INVENTORY_READ,
    Permissions.REPORT_PRODUCT_READ,
    Permissions.REPORT_PURCHASE_READ,
    Permissions.REPORT_SUPPLIER_READ,
    Permissions.REPORT_OPERATIONS_READ,
    Permissions.REPORT_EXPORT,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
  ],
  [Roles.WAREHOUSE_STAFF]: [
    Permissions.TRANSACTION_READ_ALL,
    Permissions.INVENTORY_READ,
    Permissions.INVENTORY_RELEASE,
    Permissions.PRODUCT_READ,
    Permissions.REPORT_OPERATIONS_READ,
    Permissions.NOTIFICATION_READ,
    Permissions.NOTIFICATION_MANAGE_PREFERENCES,
    Permissions.NOTIFICATION_ACKNOWLEDGE,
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
  return permissionList.some((p) => permissions.includes(p));
};

export const hasAllPermissions = (userRole, permissionList) => {
  if (userRole === Roles.BUSINESS_OWNER || userRole === Roles.SUPER_ADMIN) return true;
  const permissions = RolePermissions[userRole] || [];
  return permissionList.every((p) => permissions.includes(p));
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
  };
  return roleHierarchy[creatorRole] || [];
};

export const canCreateRole = (creatorRole, targetRole) => {
  const allowed = getAllowedRolesToCreate(creatorRole);
  return allowed.includes(targetRole);
};

export const getStoreAccessLevel = (user) => {
  if (!user) return 'NONE';
  const effRole = user.effectiveBusinessRole || user.role;
  if (effRole === Roles.SUPER_ADMIN || effRole === Roles.BUSINESS_OWNER) return 'ALL';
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
