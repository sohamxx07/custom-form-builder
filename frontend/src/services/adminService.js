import api from '../api/axios';

export const adminService = {
  getOverview: async (params = {}) => {
    const res = await api.get('/admin/overview', { params });
    return res.data?.data;
  },
  getUsers: async (params = {}) => {
    const res = await api.get('/admin/users', { params });
    return res.data?.data;
  },
  getUserDetails: async (userId, params = {}) => {
    const res = await api.get(`/admin/users/${userId}`, { params });
    return res.data?.data;
  },
  getAllForms: async (params = {}) => {
    const res = await api.get('/admin/forms', { params });
    return res.data?.data;
  },
  getFormDetails: async (formId, params = {}) => {
    const res = await api.get(`/admin/forms/${formId}`, { params });
    return res.data?.data;
  },
  getAllResponses: async (params = {}) => {
    const res = await api.get('/admin/responses', { params });
    return res.data?.data;
  },
  getResponseDetails: async (responseId, params = {}) => {
    const res = await api.get(`/admin/responses/${responseId}`, { params });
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
