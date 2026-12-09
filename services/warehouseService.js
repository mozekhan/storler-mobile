import api from './api';
import ENDPOINTS from '../constants/apiEndpoints';

class WarehouseService {
  /**
   * Get warehouse dashboard stats
   * @param {string} storeId - Store ID (required for Super Admin)
   */
  async getStats(storeId = null) {
    const params = storeId ? { storeId } : {};
    const response = await api.get(ENDPOINTS.WAREHOUSE.STATS, { params });
    return response.data.data;
  }

  /**
   * Get warehouse transactions with filters
   * Supports: page, limit, status, startDate, endDate, storeId
   */
    async getTransactions(params = {}) {
    // Caller (warehouse.jsx) already resolves storeId and passes it in `params`.
    // Trust it — no AuthService round-trip needed here.
    const response = await api.get(ENDPOINTS.WAREHOUSE.TRANSACTIONS, { params });
    return response.data.data;
  }

  /**
   * Get transaction details for warehouse processing
   * @param {string} id - Transaction ID
   */
  async getTransactionForWarehouse(id) {
    const response = await api.get(ENDPOINTS.WAREHOUSE.GET_TRANSACTION(id));
    return response.data.data;
  }

  /**
   * Release stock for a transaction
   * @param {string} transactionId - Transaction ID
   * @param {Array} releasedItems - Array of { productId, quantity }
   */
  async releaseStock(transactionId, releasedItems) {
    const response = await api.post(ENDPOINTS.WAREHOUSE.RELEASE(transactionId), {
      releasedItems,
    });
    return response.data.data;
  }

  /**
   * Complete a transaction (mark as completed)
   * @param {string} transactionId - Transaction ID
   */
  async completeTransaction(transactionId) {
    const response = await api.post(ENDPOINTS.WAREHOUSE.COMPLETE(transactionId));
    return response.data.data;
  }

  /**
   * Get inventory item details for warehouse
   * @param {string} productId - Product ID
   * @param {string} storeId - Store ID (required for Super Admin)
   */
  async getInventoryItem(productId, storeId = null) {
    const params = storeId ? { storeId } : {};
    const response = await api.get(ENDPOINTS.WAREHOUSE.INVENTORY_ITEM(productId), { params });
    return response.data.data;
  }

  /**
   * Bulk update inventory warehouse locations
   * @param {Array} updates - Array of { productId, location: { aisle, shelf, bin } }
   */
  async bulkUpdateLocations(updates) {
    const response = await api.put(ENDPOINTS.WAREHOUSE.BULK_LOCATIONS, { updates });
    return response.data.data;
  }

  /**
   * Get release queue (transactions ready for release, including PARTIALLY_RELEASED)
   * @param {string} storeId - Store ID (required for Super Admin / Owner)
   */
  async getReleaseQueue(storeId = null) {
    const params = storeId ? { storeId, limit: 50 } : { limit: 50 };
    try {
      const response = await api.get('/warehouse/release-queue', { params });
      return response.data.data;
    } catch {
      // Fallback: fetch from warehouse stats releaseQueue if endpoint unavailable
      const stats = await this.getStats(storeId);
      return stats?.releaseQueue || [];
    }
  }
}

export default new WarehouseService();