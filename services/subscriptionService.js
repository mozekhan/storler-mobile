// services/subscriptionService.js
import api from './api';

class SubscriptionService {
  async getCurrent() {
    const response = await api.get('/subscriptions/current');
    return response.data.data;
  }

  async getAvailablePlans() {
    const response = await api.get('/subscriptions/plans');
    return response.data.data;
  }

  async getPlans() {
    return this.getAvailablePlans();
  }

  async getUsage() {
    const response = await api.get('/subscriptions/usage');
    return response.data.data;
  }

  async getQuote({ planCode, billingPeriod, currency = 'NGN' }) {
    const response = await api.post('/subscriptions/quote', {
      planCode,
      billingPeriod,
      currency,
    });
    return response.data.data;
  }

  async switchToFreePlan() {
    const response = await api.post('/subscriptions/switch-to-free');
    return response.data;
  }
}

export default new SubscriptionService();