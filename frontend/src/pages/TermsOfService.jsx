import React from 'react';
import LegalDocumentLayout from '../components/LegalDocumentLayout';

const TERMS_SECTIONS = [
  {
    id: 'account-responsibilities',
    title: 'Account Responsibilities',
    paragraphs: [
      'You must provide accurate registration details and safeguard your account credentials and active browser sessions. You are responsible for all forms, themes, file upload rules, and activities performed under your CloudForms account.',
    ],
  },
  {
    id: 'free-plan',
    title: 'Free Plan — Five Lifetime Form Creations',
    paragraphs: [
      'CloudForms offers a Free tier at ₹0 that permits up to five (5) lifetime form creations per account, along with standard fields, shareable public links, basic themes, and dashboard response viewing.',
      'The Free quota measures total lifetime forms created under your account. Deleting an existing form does not restore or increment your remaining lifetime creation quota.',
    ],
  },
  {
    id: 'pro-plan',
    title: 'Pro Plan Features',
    paragraphs: [
      'CloudForms Pro plans (₹299/month or ₹2,999/year) provide unlimited form creations, unlimited response collection within platform upload rules, custom theme customization, encrypted sensitive field types (PAN and Aadhaar), downloadable payment receipts, and priority email support.',
    ],
  },
  {
    id: 'manual-renewal',
    title: 'Manual Renewal Payment Rules',
    paragraphs: [
      'Manual Renewal uses one-time payments processed through the Razorpay Orders API. Each verified payment activates or extends Pro access for one billing period (monthly or yearly) without storing a recurring payment mandate or automatically charging you at cycle end.',
      'To continue Pro access after a manual period expires, you must initiate a new renewal payment manually from your Dashboard or Pricing page.',
    ],
  },
  {
    id: 'autopay-availability',
    title: 'AutoPay Availability & Authorization Requirements',
    paragraphs: [
      'Recurring AutoPay billing (via Razorpay Subscriptions / user-authorized UPI or card mandates) is NOT currently operational because Razorpay Subscriptions API access is pending activation on the payment gateway merchant account.',
      'If and when AutoPay becomes available in a future activation, recurring charges will occur only after explicit user authorization via Razorpay mandate checkout and will remain governed by Razorpay mandate rules.',
    ],
  },
  {
    id: 'cancellation-and-expiry',
    title: 'Subscription Cancellation and Expiry',
    paragraphs: [
      'You may schedule subscription cancellation from your Workspace Dashboard. When scheduled at cycle end, your Pro entitlements remain active through the remainder of the current paid billing period, after which your account transitions cleanly back to the Free tier.',
      'If an active recurring payment fails (when AutoPay is enabled), CloudForms provides a 72-hour grace period for payment retry before reverting entitlements to Free limits. Existing forms and previously collected responses remain stored in your account.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use',
    paragraphs: [
      'You agree to use CloudForms only for lawful personal, educational, internal operational, or business data-collection workflows and in compliance with applicable Indian and regional regulations.',
    ],
  },
  {
    id: 'prohibited-activities',
    title: 'Prohibited Activities',
    bullets: [
      'Creating phishing forms, deceptive impersonation pages, or credential-harvesting campaigns.',
      'Collecting PAN, Aadhaar, financial identifiers, or personal documents unlawfully, fraudulently, or without clear respondent notice.',
      'Uploading or soliciting malicious executables, unlawful content, or files exceeding permitted formats/limits.',
      'Automated scraping, denial-of-service attempts, or bypassing CloudForms rate limiting, JWT checks, or Google reCAPTCHA v3 protections.',
    ],
  },
  {
    id: 'ownership-and-data',
    title: 'Form Ownership and Submitted Data Responsibilities',
    paragraphs: [
      'Creators retain ownership of the form schemas, branding, and content they create. Form creators act as controllers of the respondent data they choose to solicit and bear responsibility for ensuring lawful basis, respondent disclosures, and safe handling of exported submissions and uploaded files.',
    ],
  },
  {
    id: 'service-limitations',
    title: 'Service Availability & Limitations',
    paragraphs: [
      'CloudForms is provided on a best-effort, as-available basis while pre-launch deployment and operational hardening are finalized. We do not guarantee uninterrupted uptime, zero-latency delivery, or external compliance certifications in this draft.',
      'File uploads are restricted to allowed document and image extensions (PDF, JPG, JPEG, PNG, WEBP, DOC, DOCX, XLS, XLSX) and configured file-size limits.',
    ],
    reviewNote:
      'Governing law, venue/jurisdiction (e.g., Maharashtra, India), limitation-of-liability caps, and refund policy specifics require legal review by CloudRegex Infotech Pvt Ltd prior to launch.',
  },
  {
    id: 'suspension-termination',
    title: 'Account Suspension & Termination',
    paragraphs: [
      'CloudRegex Infotech Pvt Ltd reserves the right to suspend or restrict accounts or public forms involved in fraud, abuse, prohibited collection activities, or repeated payment/security violations.',
    ],
  },
  {
    id: 'terms-contact',
    title: 'Contact Information',
    paragraphs: [
      'For questions regarding these Terms of Service or billing support, contact CloudRegex Infotech Pvt Ltd (Baramati, Maharashtra, India) at support@cloudforms.io or visit https://cloudregex.com/.',
    ],
  },
];

const TermsOfService = () => {
  return (
    <LegalDocumentLayout
      badgeLabel="Draft Terms — Legal Review Required"
      title="Terms of Service"
      subtitle="Rules governing CloudForms accounts, Free & Pro plan limits, Manual Renewal billing, AutoPay availability notice, acceptable use, and creator data responsibilities."
      draftNotice="These Terms of Service are a pre-launch draft grounded in currently implemented CloudForms functionality and must undergo legal review by CloudRegex Infotech Pvt Ltd before public publication. Recurring AutoPay is currently unavailable upstream and is accurately disclosed below."
      lastUpdatedNote="Status: Pre-launch Draft (Requires Legal Review Prior to Publication)"
      alternateLink={{
        to: '/privacy',
        label: 'View Privacy Policy',
        icon: 'privacy',
      }}
      sections={TERMS_SECTIONS}
    />
  );
};

export default TermsOfService;
