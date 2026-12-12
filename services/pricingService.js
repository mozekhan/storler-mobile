import api from './api';

/**
 * Mobile client for the Storler Universal Pricing Engine.
 * All pricing evaluations are server-authoritative via POST /pricing/evaluate.
 */
const PricingService = {
  async evaluateCart({
    items = [],
    customerId = null,
    priceListId = null,
    storeId = null,
    documentDiscount = null,
    deliveryFee = 0,
    additionalCharges = 0,
    approvalToken = null,
  }) {
    const res = await api.post('/pricing/evaluate', {
      items,
      customerId,
      priceListId,
      storeId,
      documentDiscount,
      deliveryFee,
      additionalCharges,
      approvalToken,
    });
    return res.data?.data;
  },

  async getSettings(storeId = null) {
    const res = await api.get('/pricing/settings', {
      params: storeId ? { storeId } : undefined,
    });
    return res.data?.data;
  },

  async updateSettings(payload, storeId = null) {
    const res = await api.put('/pricing/settings', {
      ...payload,
      ...(storeId ? { storeId } : {}),
    });
    return res.data?.data;
  },

  async listPriceLists({ includeInactive = false } = {}) {
    const res = await api.get('/pricing/price-lists', {
      params: includeInactive ? { includeInactive: true } : undefined,
    });
    return res.data?.data?.priceLists || [];
  },

  async createPriceList(payload) {
    const res = await api.post('/pricing/price-lists', payload);
    return res.data?.data;
  },

  async updatePriceList(id, payload) {
    const res = await api.put(`/pricing/price-lists/${id}`, payload);
    return res.data?.data;
  },

  async togglePriceList(id) {
    const res = await api.patch(`/pricing/price-lists/${id}/toggle`);
    return res.data?.data;
  },

  async deletePriceList(id) {
    const res = await api.delete(`/pricing/price-lists/${id}`);
    return res.data?.data;
  },

  async getProductPricing(productId, storeId = null) {
    const res = await api.get(`/pricing/products/${productId}`, {
      params: storeId ? { storeId } : undefined,
    });
    return res.data?.data;
  },

  async saveProductPricing(productId, payload) {
    const res = await api.put(`/pricing/products/${productId}`, payload);
    return res.data?.data;
  },

  async listCustomers(search = '') {
    const res = await api.get('/customers', {
      params: { search: search || undefined, limit: 100 },
    });
    return res.data?.data?.customers || [];
  },

  async listCustomerGroups() {
    const res = await api.get('/pricing/customer-groups');
    return res.data?.data?.groups || res.data?.data?.customerGroups || [];
  },

  async createCustomerGroup(payload) {
    const res = await api.post('/pricing/customer-groups', payload);
    return res.data?.data;
  },

  async listCustomerAgreements(params = {}) {
    const res = await api.get('/pricing/customer-agreements', { params });
    return res.data?.data?.agreements || [];
  },

  async createCustomerAgreement(payload) {
    const res = await api.post('/pricing/customer-agreements', payload);
    return res.data?.data;
  },

  async requestApproval(payload) {
    const res = await api.post('/pricing/approvals', payload);
    return res.data?.data;
  },

  async listApprovals(status = 'PENDING') {
    const res = await api.get('/pricing/approvals', {
      params: { status: status || undefined },
    });
    return res.data?.data?.approvals || [];
  },

  async approveRequest(approvalId, reviewNotes = '') {
    const res = await api.post(`/pricing/approvals/${approvalId}/approve`, { reviewNotes });
    return res.data?.data;
  },

  async rejectRequest(approvalId, rejectionReason) {
    const res = await api.post(`/pricing/approvals/${approvalId}/reject`, { rejectionReason });
    return res.data?.data;
  },
};

export default PricingService;
