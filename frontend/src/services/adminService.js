import api from '../api/axios';

export const adminService = {
  getOverview: async () => {
    const res = await api.get('/admin/overview');
    return res.data?.data;
  },
  getUsers: async (params = {}) => {
    const res = await api.get('/admin/users', { params });
    return res.data?.data;
  },
  getUserDetails: async (userId) => {
    const res = await api.get(`/admin/users/${userId}`);
    return res.data?.data;
  },
  getSubscriptions: async (params = {}) => {
    const res = await api.get('/admin/subscriptions', { params });
    return res.data?.data;
  },
  getPayments: async (params = {}) => {
    const res = await api.get('/admin/payments', { params });
    return res.data?.data;
  },
  getWebhookEvents: async (params = {}) => {
    const res = await api.get('/admin/webhooks', { params });
    return res.data?.data;
  },
};
