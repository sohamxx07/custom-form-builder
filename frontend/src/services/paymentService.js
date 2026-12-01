import api from '../api/axios';

/**
 * Service for Payment History and Invoice Download APIs
 */
export const paymentService = {
  /**
   * Retrieve paginated payment history for authenticated user
   * @param {Object} [params]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=10]
   * @param {string} [params.status] - 'captured', 'failed', 'refunded', 'authorized'
   * @param {string} [params.startDate]
   * @param {string} [params.endDate]
   * @returns {Promise<{ payments: Array, pagination: Object }>}
   */
  async getPaymentHistory(params = {}) {
    const response = await api.get('/payments/history', { params });
    return response.data.data;
  },

  /**
   * Download payment receipt / invoice PDF
   * Triggers native browser file download
   *
   * @param {number|string} paymentId
   * @param {string} [receiptNumber] - Optional receipt number for friendly filename
   * @returns {Promise<boolean>}
   */
  async downloadInvoice(paymentId, receiptNumber = null) {
    const response = await api.get(`/payments/${paymentId}/invoice`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;

    const friendlyName = receiptNumber
      ? `CloudForms-Receipt-${receiptNumber}.pdf`
      : `CloudForms-Receipt-${paymentId}.pdf`;

    link.setAttribute('download', friendlyName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);

    return true;
  },
};

export default paymentService;
