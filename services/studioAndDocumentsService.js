import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import api from './api';

async function downloadAndSharePdf(endpointPath, filename) {
  const token = await AsyncStorage.getItem('accessToken');
  const activeBizStr = await AsyncStorage.getItem('activeBusiness');
  const userStr = await AsyncStorage.getItem('user');

  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const biz = activeBizStr ? JSON.parse(activeBizStr) : null;
    if (biz?._id) headers['X-Business-Id'] = String(biz._id);
  } catch {}
  try {
    const u = userStr ? JSON.parse(userStr) : null;
    const storeId = u?.currentStoreId?._id || u?.currentStoreId || u?.storeId?._id || u?.storeId;
    if (storeId) headers['X-Store-Id'] = String(storeId);
  } catch {}

  const base = api.defaults.baseURL || '';
  const url = `${base}${endpointPath}`;
  const targetUri = `${FileSystem.cacheDirectory}${filename}`;
  const res = await FileSystem.downloadAsync(url, targetUri, { headers });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Failed to download PDF (status ${res.status})`);
  }
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(res.uri, {
      mimeType: 'application/pdf',
      dialogTitle: filename,
      UTI: 'com.adobe.pdf',
    });
  }
  return res.uri;
}

const StudioAndDocumentsService = {
  // ===== AI PRODUCT STUDIO =====
  async getStudioMeta() {
    const res = await api.get('/v1/product-studio/meta');
    return res.data.data;
  },

  async uploadProductImage({
    uri,
    mimeType = 'image/jpeg',
    fileName = 'product.jpg',
    productId = null,
    style = 'AUTO STUDIO',
    category = '',
    productName = '',
    description = '',
    autoEnhance = true,
  }) {
    const form = new FormData();
    form.append('image', {
      uri,
      type: mimeType || 'image/jpeg',
      name: fileName || 'product.jpg',
    });
    if (productId) form.append('productId', String(productId));
    form.append('style', style || 'AUTO STUDIO');
    if (category) form.append('category', category);
    if (productName) form.append('productName', productName);
    if (description) form.append('description', description);
    form.append('autoEnhance', autoEnhance ? 'true' : 'false');

    const res = await api.post('/v1/product-studio/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return res.data.data;
  },

  async getStudioJob(jobId) {
    const res = await api.get(`/v1/product-studio/jobs/${jobId}`);
    return res.data.data;
  },

  async reprocessImage({ productId, jobId, style = 'AUTO STUDIO', category = '' }) {
    const res = await api.post('/v1/product-studio/reprocess', {
      productId,
      jobId,
      style,
      category,
    });
    return res.data.data;
  },

  async approveEnhanced({ productId, jobId }) {
    const res = await api.post('/v1/product-studio/approve', { productId, jobId });
    return res.data.data;
  },

  async restoreOriginal({ productId }) {
    const res = await api.post('/v1/product-studio/restore-original', { productId });
    return res.data.data;
  },

  async deleteProductImages(productId, scope = 'all') {
    const res = await api.delete(`/v1/product-studio/products/${productId}/images?scope=${scope}`);
    return res.data.data;
  },

  // ===== CATALOGUES (ENTERPRISE) =====
  async listCatalogues() {
    const res = await api.get('/v1/catalogues');
    return res.data.data || [];
  },

  async getCatalogueTemplates() {
    const res = await api.get('/v1/catalogues/templates');
    return res.data.data || [];
  },

  async createCatalogue(payload) {
    const res = await api.post('/v1/catalogues', payload);
    return res.data.data;
  },

  async duplicateCatalogue(id) {
    const res = await api.post(`/v1/catalogues/${id}/duplicate`);
    return res.data.data;
  },

  async archiveCatalogue(id) {
    const res = await api.post(`/v1/catalogues/${id}/archive`);
    return res.data.data;
  },

  async shareCatalogue(id) {
    const res = await api.post(`/v1/catalogues/${id}/share`);
    return res.data.data;
  },

  async downloadCataloguePdf(id, catalogueNumber = 'catalogue') {
    return downloadAndSharePdf(`/v1/catalogues/${id}/pdf`, `${catalogueNumber}.pdf`);
  },

  // ===== QUOTATIONS (ENTERPRISE) =====
  async getQuotationDashboard() {
    const res = await api.get('/v1/quotations/dashboard');
    return res.data.data;
  },

  async listQuotations(params = {}) {
    const res = await api.get('/v1/quotations', { params });
    return res.data.data || [];
  },

  async getQuotation(id) {
    const res = await api.get(`/v1/quotations/${id}`);
    return res.data.data;
  },

  async createQuotation(payload) {
    const res = await api.post('/v1/quotations', payload);
    return res.data.data;
  },

  async transitionQuotationStatus(id, status, reason = '') {
    const res = await api.post(`/v1/quotations/${id}/status/${status}`, { reason });
    return res.data.data;
  },

  async reviseQuotation(id, reason = 'Updated quotation') {
    const res = await api.post(`/v1/quotations/${id}/revise`, { reason });
    return res.data.data;
  },

  async shareQuotation(id) {
    const res = await api.post(`/v1/quotations/${id}/share`);
    return res.data.data;
  },

  async convertQuotationToSale(id) {
    const res = await api.post(`/v1/quotations/${id}/convert`, {});
    return res.data.data;
  },

  async downloadQuotationPdf(id, quotationNumber = 'quotation') {
    return downloadAndSharePdf(`/v1/quotations/${id}/pdf`, `${quotationNumber}.pdf`);
  },

  // ===== DOCUMENT DESIGN STUDIO (ENTERPRISE) =====
  async getDesignStudioMeta() {
    const res = await api.get('/v1/document-design/meta');
    return res.data.data;
  },

  async listDesignTemplates(documentType = null) {
    const res = await api.get('/v1/document-design/templates', {
      params: documentType ? { documentType } : {},
    });
    return res.data.data;
  },

  async createDesignTemplate(payload) {
    const res = await api.post('/v1/document-design/templates', payload);
    return res.data.data;
  },

  async updateDesignTemplate(id, payload) {
    const res = await api.patch(`/v1/document-design/templates/${id}`, payload);
    return res.data.data;
  },

  async duplicateDesignTemplate(id, name = null) {
    const res = await api.post(`/v1/document-design/templates/${id}/duplicate`, name ? { name } : {});
    return res.data.data;
  },

  async deleteDesignTemplate(id) {
    const res = await api.delete(`/v1/document-design/templates/${id}`);
    return res.data.data;
  },

  async setDefaultDesignTemplate(id, documentType) {
    const res = await api.post(`/v1/document-design/templates/${id}/set-default`, { documentType });
    return res.data.data;
  },

  async getDocumentBranding() {
    const res = await api.get('/v1/document-design/branding');
    return res.data.data;
  },

  async updateDocumentBranding(payload) {
    const res = await api.put('/v1/document-design/branding', payload);
    return res.data.data;
  },

  async uploadDocumentBrandLogo(asset, assetType = 'logo') {
    const formData = new FormData();
    const uri = asset.uri;
    const filename = asset.fileName || uri.split('/').pop() || 'brand-logo.png';
    const ext = filename.split('.').pop()?.toLowerCase();
    const mimeType =
      asset.mimeType ||
      (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

    formData.append('logo', {
      uri,
      name: filename,
      type: mimeType,
    });
    formData.append('assetType', assetType);

    const res = await api.post('/v1/document-design/branding/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async aiGenerateDesignTemplate(payload) {
    const res = await api.post('/v1/document-design/ai/generate', payload);
    return res.data.data;
  },

  async aiRefineDesignTemplate(payload) {
    const res = await api.post('/v1/document-design/ai/refine', payload);
    return res.data.data;
  },

  async aiAnalyseBrandLogo(logoUrl = null) {
    const res = await api.post('/v1/document-design/ai/analyse-brand', logoUrl ? { logoUrl } : {});
    return res.data.data;
  },
};

export default StudioAndDocumentsService;
