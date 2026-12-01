/**
 * PDF Invoice & Payment Receipt Generator for CloudForms SaaS
 * A product by CloudRegex Infotech Pvt Ltd, Baramati, Maharashtra, India.
 */
let PDFDocument;
try {
  PDFDocument = require('pdfkit');
} catch (e) {
  PDFDocument = require('pdfkit/js/pdfkit.js');
}

/**
 * Deterministically generates an invoice/receipt number from payment ID and creation date.
 * Guarantees zero duplicate numbers and strict reproducibility.
 *
 * @param {Object} payment - Sequelize Payment model instance or plain object
 * @returns {string} Receipt number in format CF-REC-YYYYMM-XXXXX
 */
function generateReceiptNumber(payment) {
  if (!payment || !payment.id) {
    throw new Error('Valid payment with ID is required to generate receipt number');
  }
  const dateObj = payment.capturedAt
    ? new Date(payment.capturedAt)
    : new Date(payment.createdAt || Date.now());
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const idStr = String(payment.id).padStart(5, '0');
  return `CF-REC-${year}${month}-${idStr}`;
}

/**
 * Generates a styled PDF receipt buffer for a captured payment.
 *
 * @param {Object} params
 * @param {Object} params.payment - Payment record
 * @param {Object} params.user - User record
 * @param {Object} [params.plan] - Associated Plan details
 * @returns {Promise<Buffer>}
 */
function generateInvoicePdfBuffer({ payment, user, plan = null }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 50,
        size: 'A4',
        info: {
          Title: `CloudForms Receipt - ${generateReceiptNumber(payment)}`,
          Author: 'CloudRegex Infotech Pvt Ltd',
          Subject: 'CloudForms SaaS Payment Receipt',
          Keywords: `Billing Type: ${payment.billingMethod === 'manual' || payment.razorpayOrderId ? 'Manual (One-Time)' : 'AutoPay (Recurring)'}`,
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const receiptNo = generateReceiptNumber(payment);
      const paymentDate = payment.capturedAt
        ? new Date(payment.capturedAt)
        : new Date(payment.createdAt || Date.now());
      const formattedDate = paymentDate.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

      const amountRupees = (payment.amount / 100).toFixed(2);
      const planName = plan?.name || (payment.amount >= 299900 ? 'Pro Yearly' : 'Pro Monthly');
      const billingInterval =
        plan?.billingInterval === 'year'
          ? 'Yearly'
          : plan?.billingInterval === 'month'
          ? 'Monthly'
          : 'Subscription';
      const paymentMethod = payment.method ? payment.method.toUpperCase() : 'ONLINE / UPI';

      // -------------------------------------------------------------
      // HEADER SECTION: Branding & Attribution
      // -------------------------------------------------------------
      doc.fillColor('#4F46E5')
        .fontSize(22)
        .font('Helvetica-Bold')
        .text('CLOUDFORMS', 50, 50);

      doc.fillColor('#64748B')
        .fontSize(9)
        .font('Helvetica')
        .text('A product by CloudRegex Infotech Pvt Ltd', 50, 78)
        .text('Baramati, Maharashtra, India', 50, 91)
        .text('support@cloudforms.dev', 50, 104);

      // Receipt Title & Meta (Right Aligned)
      doc.fillColor('#0F172A')
        .fontSize(16)
        .font('Helvetica-Bold')
        .text('PAYMENT RECEIPT', 300, 50, { align: 'right' });

      doc.fillColor('#334155')
        .fontSize(9)
        .font('Helvetica')
        .text(`Receipt No: ${receiptNo}`, 300, 74, { align: 'right' })
        .text(`Date: ${formattedDate}`, 300, 88, { align: 'right' });

      // Payment Status Badge
      const statusText = (payment.status || 'captured').toUpperCase();
      doc.fillColor(payment.status === 'captured' ? '#16A34A' : '#DC2626')
        .font('Helvetica-Bold')
        .text(`Status: ${statusText}`, 300, 102, { align: 'right' });

      // Horizontal Divider
      doc.strokeColor('#E2E8F0')
        .lineWidth(1)
        .moveTo(50, 126)
        .lineTo(545, 126)
        .stroke();

      // -------------------------------------------------------------
      // CUSTOMER & PAYMENT DETAILS SECTION
      // -------------------------------------------------------------
      const billingType =
        payment.billingMethod === 'manual' || payment.razorpayOrderId
          ? 'Manual (One-Time)'
          : (payment.razorpaySubscriptionId ? 'AutoPay (Recurring)' : 'One-Time Payment');

      doc.fillColor('#64748B')
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('BILLED TO:', 50, 142);

      doc.fillColor('#0F172A')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(user?.name || 'Valued CloudForms Customer', 50, 155);

      doc.fillColor('#475569')
        .fontSize(9)
        .font('Helvetica')
        .text(user?.email || 'N/A', 50, 170)
        .text(`Customer ID: CF-USR-${user?.id || '000'}`, 50, 184);

      doc.fillColor('#64748B')
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('PAYMENT DETAILS:', 320, 142);

      doc.fillColor('#0F172A')
        .fontSize(9)
        .font('Helvetica')
        .text(`Gateway Reference: ${payment.razorpayPaymentId || 'N/A'}`, 320, 155)
        .text(`Billing Type: ${billingType}`, 320, 169)
        .text(`Payment Method: ${paymentMethod}`, 320, 183)
        .text(`Currency: ${payment.currency || 'INR'}`, 320, 197);

      // -------------------------------------------------------------
      // LINE ITEMS TABLE
      // -------------------------------------------------------------
      const tableTop = 225;

      // Table Header Background
      doc.rect(50, tableTop, 495, 24)
        .fillColor('#F1F5F9')
        .fill();

      // Table Header Texts
      doc.fillColor('#475569')
        .fontSize(9)
        .font('Helvetica-Bold')
        .text('Description', 60, tableTop + 7)
        .text('Interval', 260, tableTop + 7)
        .text('Qty', 350, tableTop + 7)
        .text('Amount (INR)', 430, tableTop + 7, { align: 'right', width: 105 });

      // Table Row Background
      const rowTop = tableTop + 24;
      doc.rect(50, rowTop, 495, 32)
        .fillColor('#FFFFFF')
        .fill();

      // Table Row Borders
      doc.strokeColor('#E2E8F0')
        .lineWidth(1)
        .rect(50, tableTop, 495, 56)
        .stroke();

      // Line item text
      doc.fillColor('#0F172A')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`CloudForms ${planName}`, 60, rowTop + 10);

      doc.fillColor('#64748B')
        .fontSize(9)
        .font('Helvetica')
        .text(billingInterval, 260, rowTop + 10)
        .text('1', 350, rowTop + 10)
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .text(`₹${amountRupees}`, 430, rowTop + 10, { align: 'right', width: 105 });

      // -------------------------------------------------------------
      // TOTALS SUMMARY SECTION
      // -------------------------------------------------------------
      const totalsTop = rowTop + 50;

      doc.strokeColor('#E2E8F0')
        .lineWidth(0.5)
        .moveTo(320, totalsTop)
        .lineTo(545, totalsTop)
        .stroke();

      doc.fillColor('#64748B')
        .fontSize(9)
        .font('Helvetica')
        .text('Subtotal:', 320, totalsTop + 8)
        .text(`₹${amountRupees}`, 430, totalsTop + 8, { align: 'right', width: 105 });

      doc.text('Tax / GST:', 320, totalsTop + 24)
        .text('₹0.00', 430, totalsTop + 24, { align: 'right', width: 105 });

      doc.strokeColor('#CBD5E1')
        .lineWidth(1)
        .moveTo(320, totalsTop + 40)
        .lineTo(545, totalsTop + 40)
        .stroke();

      // Total Highlight Box
      doc.rect(320, totalsTop + 46, 225, 30)
        .fillColor('#EEF2FF')
        .fill();

      doc.fillColor('#4F46E5')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Total Paid:', 330, totalsTop + 54)
        .text(`₹${amountRupees} INR`, 430, totalsTop + 54, { align: 'right', width: 105 });

      // -------------------------------------------------------------
      // NOTICE & FOOTER
      // -------------------------------------------------------------
      const noteTop = totalsTop + 100;

      doc.fillColor('#64748B')
        .fontSize(8)
        .font('Helvetica-Oblique')
        .text(
          'Note: This document is a formal payment receipt issued by CloudRegex Infotech Pvt Ltd confirming payment capture. If applicable, tax invoice details are provided as per Indian GST regulations when registered.',
          50,
          noteTop,
          { width: 495 }
        );

      doc.strokeColor('#E2E8F0')
        .lineWidth(1)
        .moveTo(50, 750)
        .lineTo(545, 750)
        .stroke();

      doc.fillColor('#94A3B8')
        .fontSize(8)
        .font('Helvetica')
        .text('CloudForms · Baramati, Maharashtra, India · https://cloudforms.dev', 50, 758, {
          align: 'center',
          width: 495,
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generateReceiptNumber,
  generateInvoicePdfBuffer,
};
