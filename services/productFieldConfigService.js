// services/productFieldConfigService.js
import api from './api';

class ProductFieldConfigService {
  async getProductConfig() {
    const response = await api.get('/product-field-config/product');
    return response.data.data;
  }

  async getPricingConfig() {
    const response = await api.get('/product-field-config/pricing');
    return response.data.data;
  }

  async updateProductConfig(fields) {
    const response = await api.put('/product-field-config/product', { fields });
    return response.data.data;
  }

  async updatePricingConfig(fields) {
    const response = await api.put('/product-field-config/pricing', { fields });
    return response.data.data;
  }
}

export default new ProductFieldConfigService();