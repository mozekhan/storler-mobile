// services/paymentProviders.js
//
// The purchase interface the UI depends on. Currently backed by
// PurchaseService (RevenueCat). If you ever swap to direct native
// (expo-iap), implement this interface and change the export.

import PurchaseService from './purchaseService';

export const purchaseProvider = {
  getAvailableProducts: (appUserId) => PurchaseService.getAvailableProducts(appUserId),
  purchase: (appUserId, packageId, metadata) =>
    PurchaseService.purchase(appUserId, packageId, metadata),
  restore: (appUserId) => PurchaseService.restore(appUserId),
  logout: () => PurchaseService.logout(),
};

export default purchaseProvider;