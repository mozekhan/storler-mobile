// services/barcodeService.js
import api from './api';

const BarcodeService = {
  /**
   * Server-authoritative barcode resolution scoped to active business & store.
   */
  async resolveBarcode(code, { context = 'catalogue', storeId = null, customerId = null, priceListId = null } = {}) {
    const params = { code: String(code || '').trim(), context };
    if (storeId) params.storeId = storeId;
    if (customerId) params.customerId = customerId;
    if (priceListId) params.priceListId = priceListId;
    const res = await api.get('/barcodes/resolve', { params });
    return res.data?.data;
  },

  async regenerateBarcode(productId, { reason = 'Authorized regeneration', keepOldActive = false } = {}) {
    const res = await api.post(`/barcodes/products/${productId}/regenerate`, {
      reason,
      keepOldActive,
    });
    return res.data?.data;
  },

  async getLabelOptions() {
    const res = await api.get('/barcodes/label-options');
    return res.data?.data;
  },

  async getPrintHistory(limit = 20) {
    const res = await api.get('/barcodes/print-history', { params: { limit } });
    return res.data?.data?.jobs || [];
  },

  async fetchLabelsPdfBase64({ items, labelSize = '50x30', barcodeType = 'CODE128', fields = {}, storeId = null }) {
    const res = await api.post(
      '/barcodes/labels/pdf',
      { items, labelSize, barcodeType, fields, storeId },
      { responseType: 'arraybuffer' },
    );
    const base64 = Buffer.from(res.data, 'binary').toString('base64');
    return {
      base64,
      totalLabels: Number(res.headers?.['x-total-labels'] || 1),
    };
  },
};

export default BarcodeService;
