import api from './api';
import ENDPOINTS from '../constants/apiEndpoints';

class ExpenseService {
  /**
   * List expenses with optional filters (page, limit, category, storeId, status, startDate, endDate)
   */
  async getExpenses(params = {}) {
    const response = await api.get(ENDPOINTS.EXPENSES.LIST, { params });
    return response.data.data;
  }

  /**
   * Create an expense
   */
  async createExpense(expenseData) {
    const response = await api.post(ENDPOINTS.EXPENSES.CREATE, expenseData);
    return response.data.data;
  }

  /**
   * Update an expense
   */
  async updateExpense(id, updates) {
    const response = await api.patch(ENDPOINTS.EXPENSES.UPDATE(id), updates);
    return response.data.data;
  }

  /**
   * Delete an expense
   */
  async deleteExpense(id) {
    const response = await api.delete(ENDPOINTS.EXPENSES.DELETE(id));
    return response.data;
  }

  /**
   * Get expense summary grouped by category
   */
  async getSummary(params = {}) {
    const response = await api.get(ENDPOINTS.EXPENSES.SUMMARY, { params });
    return response.data.data;
  }
}

export default new ExpenseService();
