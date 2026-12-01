import api from '../api/axios';

/**
 * Service for Subscription and Plan APIs
 */
export const subscriptionService = {
  /**
   * Retrieve all publicly available active plans
   * @returns {Promise<Array>} Array of active plans
   */
  async getPlans() {
    const response = await api.get('/plans');
    return response.data.data || [];
  },

  /**
   * Retrieve current user's effective subscription and usage details
   * @returns {Promise<{ plan: Object, subscription: Object, usage: Object }>}
   */
  async getCurrentSubscription() {
    const response = await api.get('/subscriptions/current');
    return response.data.data;
  },

  /**
   * Retrieve current user's subscription history
   * @returns {Promise<Array>} List of past and current subscription records
   */
  async getSubscriptionHistory() {
    const response = await api.get('/subscriptions/history');
    return response.data.data || [];
  },

  /**
   * Initiate a Pro recurring subscription
   * @param {string} planCode - 'pro_monthly' or 'pro_yearly'
   * @returns {Promise<Object>} Created subscription data including checkout details
   */
  async createSubscription(planCode) {
    const response = await api.post('/subscriptions/create', { planCode, billingMethod: 'autopay' });
    return response.data.data;
  },

  /**
   * Verify Razorpay payment signature and activate Pro subscription
   * @param {Object} payload
   * @param {string} payload.razorpay_payment_id
   * @param {string} payload.razorpay_subscription_id
   * @param {string} payload.razorpay_signature
   * @returns {Promise<Object>} Verification result with activated subscription
   */
  async verifyPayment(payload) {
    const response = await api.post('/subscriptions/verify', payload);
    return response.data.data;
  },

  /**
   * Create an order for a one-time manual Pro payment
   * @param {string} planCode - 'pro_monthly' or 'pro_yearly'
   * @returns {Promise<Object>} Order data including checkout details
   */
  async createManualOrder(planCode) {
    const response = await api.post('/subscriptions/manual/create-order', { planCode });
    return response.data.data;
  },

  /**
   * Verify Razorpay payment signature for a one-time manual payment
   * @param {Object} payload
   * @param {string} payload.razorpay_order_id
   * @param {string} payload.razorpay_payment_id
   * @param {string} payload.razorpay_signature
   * @param {string} [payload.planCode]
   * @returns {Promise<Object>} Verification result with activated/renewed subscription
   */
  async verifyManualPayment(payload) {
    const response = await api.post('/subscriptions/manual/verify', payload);
    return response.data.data;
  },

  /**
   * Cancel user's active Pro subscription
   * @param {Object} [options]
   * @param {number|string} [options.subscriptionId] - Optional specific subscription ID
   * @param {boolean} [options.cancelAtCycleEnd=true] - Whether to cancel at end of billing cycle
   * @returns {Promise<Object>} Cancellation confirmation data
   */
  async cancelSubscription(options = {}) {
    const response = await api.post('/subscriptions/cancel', options);
    return response.data.data;
  },

  /**
   * Retrieve current user's subscription payment, mandate, and retry status
   * @returns {Promise<Object>}
   */
  async getPaymentStatus() {
    const response = await api.get('/subscriptions/payment-status');
    return response.data.data;
  },

  /**
   * Initiate a payment retry checkout session for past-due subscriptions
   * @param {Object} [options]
   * @param {number|string} [options.subscriptionId]
   * @returns {Promise<Object>}
   */
  async retryPayment(options = {}) {
    const response = await api.post('/subscriptions/retry-payment', options);
    return response.data.data;
  },

  /**
   * Retrieve diagnostic Razorpay gateway connectivity and plan status
   * @returns {Promise<Object>}
   */
  async getGatewayStatus() {
    const response = await api.get('/plans/razorpay-status');
    return response.data.data;
  },
};

export default subscriptionService;
