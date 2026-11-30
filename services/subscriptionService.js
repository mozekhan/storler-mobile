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

  async getUsage() {
    const response = await api.get('/subscriptions/usage');
    return response.data.data;
  }
}

export default new SubscriptionService();