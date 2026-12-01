import React from 'react';
import LegalDocumentLayout from '../components/LegalDocumentLayout';

const PRIVACY_SECTIONS = [
  {
    id: 'registration-info',
    title: 'Information Collected During Registration',
    paragraphs: [
      'When you register a CloudForms creator account directly with email and password, we collect your name, email address, and your chosen password. Passwords are hashed before storage using bcrypt and are never stored in plain text.',
      'We also maintain non-sensitive account usage metadata (such as your lifetime count of forms created and active form count) to apply plan limits fairly.',
    ],
  },
  {
    id: 'google-auth',
    title: 'Google Authentication',
    paragraphs: [
      'If you choose "Continue with Google", authentication is handled through Google Identity Services. CloudForms verifies your Google ID token server-side and stores your verified email address, display name, Google account identifier, and profile avatar URL returned by Google.',
      'If an email-and-password account with the same email already exists, CloudForms may require existing account password verification before linking Google Sign-In to prevent unauthorized account takeover.',
    ],
  },
  {
    id: 'forms-and-responses',
    title: 'Forms and Submitted Responses',
    paragraphs: [
      'When creators design forms, CloudForms stores form titles, descriptions, publication status, custom slugs, theme preferences, and field definitions.',
      'When respondents submit a published public form (which does not require a respondent account), CloudForms stores the submitted answers, timestamps, and any uploaded files matching the creator’s configured file-type and size limits. Submitted responses and uploaded files are scoped to the owning creator account.',
    ],
  },
  {
    id: 'sensitive-pan-aadhaar',
    title: 'PAN and Aadhaar Sensitive Information Handling & Encryption',
    paragraphs: [
      'Form creators may optionally include PAN Card or Aadhaar UID fields in their forms. Before database persistence, submitted PAN and Aadhaar field values are validated for expected format and encrypted server-side using AES-256-GCM field-level encryption.',
      'In creator response tables, sensitive fields are displayed in masked format by default, and stored values remain encrypted at rest within response records under the server encryption key.',
    ],
    reviewNote:
      'Form creators collecting PAN or Aadhaar details remain responsible for disclosing their own collection purpose to respondents. CloudForms does not claim external privacy or security certifications in this draft.',
  },
  {
    id: 'tokens-and-cookies',
    title: 'Cookies and Authentication Tokens',
    paragraphs: [
      'CloudForms uses signed JSON Web Tokens (JWT) stored in your browser’s localStorage alongside basic signed-in user profile metadata to keep creator sessions authenticated across API requests.',
      'CloudForms does not set advertising or cross-site behavioral tracking cookies. Third-party integrations embedded for login and bot protection (Google Sign-In and Google reCAPTCHA v3) may set or read technical cookies/storage governed by Google’s policies.',
    ],
  },
  {
    id: 'google-recaptcha',
    title: 'Google reCAPTCHA',
    paragraphs: [
      'CloudForms integrates Google reCAPTCHA v3 on authentication forms and public form submissions to evaluate automated/bot requests before processing them. Interaction signals collected by the reCAPTCHA script are processed by Google subject to the Google Privacy Policy and Terms of Service.',
    ],
  },
  {
    id: 'razorpay-payments',
    title: 'Razorpay Payment Processing',
    paragraphs: [
      'Paid CloudForms Pro upgrades are processed through Razorpay Checkout. Card numbers, UPI credentials, and banking details are collected directly by Razorpay and are not stored on CloudForms servers.',
      'CloudForms records transaction references required for billing and invoice history, including plan codes, Razorpay order/payment/subscription identifiers, billing method (Manual Renewal or AutoPay if enabled), transaction amounts, payment status, timestamps, and downloadable receipt metadata.',
    ],
  },
  {
    id: 'retention-and-deletion',
    title: 'Data Retention and Deletion',
    paragraphs: [
      'Creators can edit or delete their forms from the dashboard. Deleting a form on a Free plan does not reset or erase your lifetime created-form counter, which stays stored to enforce the 5-lifetime-form Free quota.',
      'Uploaded form files remain stored on configured application storage while associated forms/responses are active. Server-side logs record operational and error diagnostics with sensitive tokens, secrets, and raw PAN/Aadhaar strings redacted.',
    ],
    reviewNote:
      'Specific data retention durations, inactive account purge schedules, backup expiry timelines, and formal user deletion/export SLA commitments must be confirmed by CloudRegex Infotech Pvt Ltd prior to public launch.',
  },
  {
    id: 'third-party-services',
    title: 'Third-Party Services',
    bullets: [
      'Google Identity Services (Google OAuth 2.0 Sign-In)',
      'Google reCAPTCHA v3 (spam and automated abuse prevention)',
      'Razorpay (payment checkout, webhook notifications, and subscription/order billing records)',
      'Cloud hosting, managed database, and persistent file storage infrastructure providers configured for production deployment',
    ],
  },
  {
    id: 'privacy-contact',
    title: 'Contact and Privacy Queries',
    paragraphs: [
      'CloudForms is a product by CloudRegex Infotech Pvt Ltd (Baramati, Maharashtra, India). For privacy questions, correction requests, or data-removal inquiries, please contact support@cloudforms.io.',
    ],
    reviewNote:
      'Confirm designated Privacy/Grievance Officer name, response window, and applicable statutory notice text before commercial launch.',
  },
];

const PrivacyPolicy = () => {
  return (
    <LegalDocumentLayout
      badgeLabel="Draft Legal Policy"
      title="Privacy Policy"
      subtitle="How CloudForms collects, processes, encrypts, and stores account, form, response, and billing information based on currently implemented functionality."
      draftNotice="This Privacy Policy reflects CloudForms' verified technical behavior and is provided as a pre-launch draft. Legal review and confirmation of highlighted policy items by CloudRegex Infotech Pvt Ltd are required before public publication."
      lastUpdatedNote="Status: Pre-launch Draft (Pending Company Legal Sign-off)"
      alternateLink={{
        to: '/terms',
        label: 'View Terms of Service',
        icon: 'terms',
      }}
      sections={PRIVACY_SECTIONS}
    />
  );
};

export default PrivacyPolicy;
