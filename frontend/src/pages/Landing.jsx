import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Sliders,
  Share2,
  ShieldCheck,
  ChevronDown,
  Mail,
  Check,
  Palette,
  MessageSquare,
  UserPlus,
  ClipboardList,
  Briefcase,
  FileUp,
  Lock,
  UserCheck,
  Server,
  Bot,
  KeyRound,
  FileCheck2,
  GripVertical,
  Plus,
  Type,
  Hash,
  AlignLeft,
  CalendarDays,
  ListFilter,
  Radio,
  CheckSquare,
  CreditCard,
  Fingerprint,
  ExternalLink,
  Info,
  Rocket,
  FileSpreadsheet,
  Layers,
  SquarePen,
  Download,
  Monitor,
  Tablet,
  Smartphone,
  Copy,
} from 'lucide-react';
import Footer from '../components/Footer';

const RevealBlock = ({ children, className = '' }) => {
  const { ref, isVisible } = useRevealOnScroll();
  return (
    <div
      ref={ref}
      className={`cf-reveal ${isVisible ? 'cf-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

const HERO_PRESET_FIELDS = [
  { id: 'name', label: 'Full Name', type: 'Short Text', required: true, sample: 'Aarav Deshmukh', encrypted: false },
  { id: 'pan', label: 'PAN Card Number', type: 'PAN Card (KYC)', required: true, sample: 'ABCDE1234F', encrypted: true },
];

const HERO_ADDABLE_FIELDS = [
  { id: 'email', label: 'Work Email', type: 'Email', required: true, sample: 'aarav@cloudregex.in', encrypted: false },
  { id: 'aadhaar', label: 'Aadhaar Number', type: 'Aadhaar (KYC)', required: true, sample: '4821 9034 1120', encrypted: true },
  { id: 'resume', label: 'Document Upload', type: 'File Upload (PDF/PNG)', required: false, sample: 'kyc-document.pdf · 1.2 MB', encrypted: false },
  { id: 'date', label: 'Onboarding Date', type: 'Date Picker', required: false, sample: '18 Dec 2026', encrypted: false },
];

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [activeFaq, setActiveFaq] = useState(0);
  const [fieldCategory, setFieldCategory] = useState('all');
  const [studioDevice, setStudioDevice] = useState('desktop');
  const [themeDemo, setThemeDemo] = useState('indigo');
  const [responseDemoScope, setResponseDemoScope] = useState('all');
  const [activeStep, setActiveStep] = useState(0);
  const [demoCopied, setDemoCopied] = useState(false);

  // Interactive Hero Form Builder State
  const [heroFields, setHeroFields] = useState(HERO_PRESET_FIELDS);
  const [selectedHeroId, setSelectedHeroId] = useState('pan');

  const selectedHeroField =
    heroFields.find((f) => f.id === selectedHeroId) || heroFields[heroFields.length - 1];

  const handleAddHeroField = (field) => {
    const exists = heroFields.some((f) => f.id === field.id);
    if (exists) {
      setSelectedHeroId(field.id);
      return;
    }
    setHeroFields((prev) => [...prev, field]);
    setSelectedHeroId(field.id);
  };

  const toggleHeroRequired = () => {
    if (!selectedHeroField) return;
    setHeroFields((prev) =>
      prev.map((f) => (f.id === selectedHeroField.id ? { ...f, required: !f.required } : f))
    );
  };

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const startPath = isAuthenticated ? '/dashboard' : '/register';

  const trustHighlights = [
    {
      title: '5 Free Lifetime Forms',
      sub: 'No expiry on starter quota',
      icon: Layers,
      tone: 'bg-[#EEF2FF] text-[#4F46E5]',
    },
    {
      title: '11 Validated Field Types',
      sub: 'Text, choice, file & KYC',
      icon: Sliders,
      tone: 'bg-[#F0F9FF] text-[#0284C7]',
    },
    {
      title: 'AES-256-GCM Protection',
      sub: 'PAN & Aadhaar encrypted',
      icon: ShieldCheck,
      tone: 'bg-[#F0F9FF] text-[#10B981]',
    },
    {
      title: 'Excel Export',
      sub: 'Formula-safe .xlsx workbooks',
      icon: FileSpreadsheet,
      tone: 'bg-[#F1F5F9] text-[#0F172A]',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create Form',
      desc: 'Set your form title and respondent instructions inside your CloudForms workspace.',
      previewTitle: 'Client Intake & Verification',
      previewMeta: 'Draft saved · 0 of 5 free slots used',
      icon: SquarePen,
    },
    {
      num: '02',
      title: 'Design & Preview',
      desc: 'Add 11 validated fields, reorder them, configure rules, and preview live themes across devices.',
      previewTitle: '3-Pane Studio + Device Preview',
      previewMeta: 'Desktop, Tablet & Mobile verified',
      icon: Palette,
    },
    {
      num: '03',
      title: 'Publish Link',
      desc: 'Activate publishing and copy a clean public URL ready for respondents without login friction.',
      previewTitle: 'Your form is live!',
      previewMeta: '/public/forms/client-intake',
      icon: Share2,
    },
    {
      num: '04',
      title: 'Track & Export',
      desc: 'Review structured submissions, filter responses, and export clean Excel (.xlsx) sheets.',
      previewTitle: 'Response Management & Excel Export',
      previewMeta: 'PAN/Aadhaar masked · ExcelJS .xlsx',
      icon: FileSpreadsheet,
    },
  ];

  const fieldCapabilities = [
    { name: 'Short Text', desc: 'Single-line names, titles, and codes', category: 'text', icon: Type },
    { name: 'Email', desc: 'Format-validated contact addresses', category: 'text', icon: Mail },
    { name: 'Number', desc: 'Numeric entries, quantities, and scores', category: 'text', icon: Hash },
    { name: 'Textarea', desc: 'Multi-line notes and detailed feedback', category: 'text', icon: AlignLeft },
    { name: 'Date', desc: 'Calendar picker for schedules and DOB', category: 'choice', icon: CalendarDays },
    { name: 'Dropdown', desc: 'Compact single-select option menus', category: 'choice', icon: ListFilter },
    { name: 'Radio Group', desc: 'Clear single-choice option lists', category: 'choice', icon: Radio },
    { name: 'Checkbox', desc: 'Multi-select preferences and consent', category: 'choice', icon: CheckSquare },
    { name: 'File Upload', desc: 'Validated document attachments up to 5 MB', category: 'verified', icon: FileUp },
    {
      name: 'PAN Card',
      desc: 'Encrypted & masked KYC identifier',
      category: 'verified',
      icon: CreditCard,
      protectedField: true,
    },
    {
      name: 'Aadhaar Number',
      desc: '12-digit encrypted & masked KYC input',
      category: 'verified',
      icon: Fingerprint,
      protectedField: true,
    },
  ];

  const filteredFields =
    fieldCategory === 'all'
      ? fieldCapabilities
      : fieldCapabilities.filter((item) => item.category === fieldCategory);

  const useCases = [
    { title: 'Feedback Forms', desc: 'Post-event surveys and product feedback loops.', icon: MessageSquare },
    { title: 'Registrations', desc: 'Workshops, campus admissions, and event sign-ups.', icon: UserPlus },
    { title: 'Surveys', desc: 'Structured research questionnaires with clean choices.', icon: ClipboardList },
    { title: 'Client Intake', desc: 'Agency onboarding briefs and project checklists.', icon: Briefcase },
    { title: 'Verified KYC', desc: 'Encrypted PAN, Aadhaar, and document collection.', icon: ShieldCheck },
  ];

  const securityItems = [
    {
      title: 'JWT Auth & Role Isolation',
      detail: 'Signed tokens and strict creator-level ownership checks on every workspace and admin route.',
      icon: Lock,
    },
    {
      title: 'Creator Workspace Isolation',
      detail: 'Forms, schemas, and submissions remain strictly scoped to their owning creator account.',
      icon: UserCheck,
    },
    {
      title: 'Schema Validation & Rate Limits',
      detail: 'Server-side checks validate required fields, file sizes, and submission request rates.',
      icon: Server,
    },
    {
      title: 'Google reCAPTCHA v3 Defense',
      detail: 'Public submission endpoints verify bot defense tokens before storing entries.',
      icon: Bot,
    },
    {
      title: 'AES-256-GCM KYC Encryption',
      detail: 'PAN and Aadhaar values are encrypted at rest and masked by default in tables and exports.',
      icon: KeyRound,
    },
    {
      title: 'Formula-Safe ExcelJS Export',
      detail: 'Server-side .xlsx generation neutralizes leading formula characters in exported cells.',
      icon: FileCheck2,
    },
  ];

  const faqs = [
    {
      q: 'Do respondents need an account?',
      a: 'No. Once you publish a form, anyone with your unique share link can complete and submit it across desktop, tablet, or mobile without signing in.',
    },
    {
      q: 'What is included in Free?',
      a: 'The Free plan includes 5 lifetime form creations, all 11 form field types, live theme preview, shareable public links, and Excel (.xlsx) export. Deleting a form does not restore the lifetime creation quota.',
    },
    {
      q: 'How does Excel export handle sensitive fields and formulas?',
      a: 'CloudForms builds genuine server-side .xlsx files with ExcelJS, generates dynamic form columns, keeps PAN and Aadhaar masked by default, and neutralizes spreadsheet formula injection.',
    },
    {
      q: 'How do Free vs Pro upgrades and payments work?',
      a: 'CloudForms Pro is ₹299/month or ₹2,999/year for unlimited form creations, unlimited responses, custom branding presets, and priority support. One-Time Manual Razorpay payment is active now for immediate Pro activation. Recurring AutoPay mandates remain pending merchant activation.',
    },
    {
      q: 'How is sensitive respondent data stored and protected?',
      a: 'Authenticated endpoints verify JWT tokens and creator ownership on the backend. Public submissions are protected with rate limiting and Google reCAPTCHA v3, while PAN and Aadhaar fields are encrypted with AES-256-GCM before storage.',
    },
  ];

  const themePalettes = {
    indigo: { label: 'Electric Indigo', primary: '#4F46E5', soft: '#EEF2FF' },
    sky: { label: 'Ocean Sky', primary: '#0284C7', soft: '#F0F9FF' },
    slate: { label: 'Midnight Slate', primary: '#0F172A', soft: '#F1F5F9' },
    emerald: { label: 'Emerald Mint', primary: '#10B981', soft: '#ECFDF5' },
  };
  const currentTheme = themePalettes[themeDemo];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip">
      {/* 1. EDITORIAL HERO + INTERACTIVE LIVE STUDIO STAGE */}
      <section className="relative pt-14 pb-20 lg:pt-20 lg:pb-28 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="cf-enter inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#64748B] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>CloudForms by CloudRegex Infotech Pvt Ltd</span>
            </div>

            <h1 className="cf-enter-delay-1 font-display text-4xl sm:text-5xl lg:text-[62px] font-semibold tracking-tight leading-[1.05] text-[#0F172A]">
              Create Forms.{' '}
              <span className="italic text-[#4F46E5]">Collect Responses.</span>{' '}
              Manage Everything.
            </h1>

            <p className="cf-enter-delay-2 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-2xl mx-auto">
              Design validated forms in a focused 3-pane studio, protect sensitive PAN &amp; Aadhaar KYC fields with AES-256-GCM encryption, publish instant links, and export clean Excel workbooks.
            </p>

            <div className="cf-enter-delay-2 flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-1">
              <Button asChild size="lg" className="w-full sm:w-auto h-12 px-7 rounded-[11px]">
                <Link to={startPath}>
                  Create Your First Form
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto h-12 px-6 rounded-[11px]"
              >
                <a href="#features">Explore Features</a>
              </Button>
            </div>

            <div className="cf-enter-delay-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />5 free lifetime forms
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />No respondent login required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />Genuine .xlsx Excel export
              </span>
            </div>
          </div>

          {/* Interactive Product-Led Hero Stage (Try adding fields live) */}
          <div className="cf-enter-delay-3 rounded-2xl border border-[#CBD5E1] bg-white shadow-elevated overflow-hidden">
            {/* Window Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#E2E8F0] bg-[#F1F5F9]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/75" />
                </div>
                <span className="text-xs font-mono text-[#64748B] truncate">
                  Interactive Studio Preview · click fields to test
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F9FF] border border-[#10B981]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  Live Canvas ({heroFields.length} fields)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
              {/* Left Clickable Field Library */}
              <div className="lg:col-span-3 p-4 sm:p-5 bg-[#F8FAFC]/70 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Click to Add Field
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                  {HERO_ADDABLE_FIELDS.map((item) => {
                    const added = heroFields.some((f) => f.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAddHeroField(item)}
                        className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-xs font-medium transition-all duration-micro cursor-pointer text-left ${
                          selectedHeroField?.id === item.id
                            ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] font-semibold'
                            : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {added ? (
                          <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Center Paper Form Canvas */}
              <div className="lg:col-span-6 p-5 sm:p-8 cf-dot-grid flex items-center justify-center">
                <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-card overflow-hidden">
                  <div className="h-1.5 w-full bg-[#4F46E5]" />
                  <div className="p-5 sm:p-6 space-y-3.5">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        Client Onboarding &amp; KYC
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Select any field below to inspect or toggle validation rules.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {heroFields.map((field) => {
                        const isSelected = selectedHeroField?.id === field.id;
                        return (
                          <button
                            key={field.id}
                            type="button"
                            onClick={() => setSelectedHeroId(field.id)}
                            className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all duration-micro cursor-pointer ${
                              isSelected
                                ? 'border-[#4F46E5] bg-[#EEF2FF]/45 ring-2 ring-[#4F46E5]/15'
                                : 'border-[#E2E8F0] bg-[#F8FAFC]/60 hover:border-[#CBD5E1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A]">
                                {field.label} {field.required && <span className="text-[#4F46E5]">*</span>}
                              </span>
                              {field.encrypted && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#10B981] bg-[#F0F9FF] px-1.5 py-0.5 rounded">
                                  <Lock className="w-2.5 h-2.5" />
                                  AES-256
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-mono text-[#64748B] mt-1">{field.sample}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#64748B]">reCAPTCHA v3 protected</span>
                      <span className="inline-flex items-center rounded-[10px] bg-[#4F46E5] px-3.5 py-1.5 text-xs font-semibold text-white">
                        Submit Form
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Live Field Inspector */}
              <div className="lg:col-span-3 p-4 sm:p-5 bg-white space-y-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Field Inspector
                </p>
                {selectedHeroField && (
                  <div className="space-y-3 text-xs">
                    <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                      <span className="text-[10px] uppercase text-[#918E85] block">Label</span>
                      <span className="font-semibold text-[#0F172A]">{selectedHeroField.label}</span>
                    </div>
                    <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                      <span className="text-[10px] uppercase text-[#918E85] block">Field Type</span>
                      <span className="font-mono text-[#0284C7] font-semibold">{selectedHeroField.type}</span>
                    </div>
                    <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center justify-between">
                      <span className="font-medium text-[#0F172A]">Required Field</span>
                      <button
                        type="button"
                        onClick={toggleHeroRequired}
                        aria-pressed={selectedHeroField.required}
                        className={`w-9 h-5 rounded-full transition-colors duration-micro relative cursor-pointer ${
                          selectedHeroField.required ? 'bg-[#4F46E5]' : 'bg-[#CBD5E1]'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-micro ${
                            selectedHeroField.required ? 'left-[18px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    {selectedHeroField.encrypted && (
                      <div className="rounded-[10px] bg-[#F0F9FF] border border-[#10B981]/25 px-3 py-2 text-[11px] text-[#10B981] font-medium">
                        Encrypted at rest &amp; masked in exports by default.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TRUST & CAPABILITIES STRIP (Crisp White Band) */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
            {trustHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5 py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{item.title}</p>
                    <p className="text-xs text-[#64748B]">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. LARGE FORM STUDIO SHOWCASE (High-Contrast Espresso-Charcoal Band) */}
      <section className="py-20 lg:py-24 bg-[#1F1D18] text-[#F8FAFC]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                Form Studio Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Built for calm focus—from first field to live preview
              </h2>
              <p className="text-sm sm:text-base text-[#C7C2B8] leading-relaxed">
                Switch effortlessly between Desktop, Tablet, and Mobile preview frames while keeping your form canvas crisp and distraction-free.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-[11px] bg-[#0F172A] p-1 border border-white/10 self-start lg:self-auto">
              {[
                { id: 'desktop', label: 'Desktop', icon: Monitor },
                { id: 'tablet', label: 'Tablet', icon: Tablet },
                { id: 'mobile', label: 'Mobile', icon: Smartphone },
              ].map((dev) => {
                const Icon = dev.icon;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => setStudioDevice(dev.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-micro cursor-pointer ${
                      studioDevice === dev.id
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#C7C2B8] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{dev.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 sm:p-10 flex justify-center">
            <div
              className={`w-full transition-all duration-panel rounded-2xl bg-white text-[#0F172A] border border-[#E2E8F0] shadow-2xl overflow-hidden ${
                studioDevice === 'mobile'
                  ? 'max-w-sm'
                  : studioDevice === 'tablet'
                  ? 'max-w-xl'
                  : 'max-w-4xl'
              }`}
            >
              <div className="h-1.5 bg-[#4F46E5]" />
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0F172A]">
                      Campus Placement Registration
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Previewing {studioDevice} layout · Validated schema
                    </p>
                  </div>
                  <Badge variant="success">Published</Badge>
                </div>

                <div className={`grid gap-4 ${studioDevice === 'desktop' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B]">Student Email *</p>
                    <p className="text-sm text-[#0F172A] mt-1">student@university.edu</p>
                  </div>
                  <div className="rounded-xl border border-[#4F46E5]/50 bg-[#EEF2FF]/50 p-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-[#B85637]">Resume Upload (PDF) *</p>
                      <p className="text-xs text-[#64748B] mt-1">Max 5 MB · Server-validated</p>
                    </div>
                    <FileUp className="w-4 h-4 text-[#4F46E5] shrink-0" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 4. ASYMMETRIC FEATURE STORYTELLING */}
      <section id="features" className="scroll-mt-20 py-20 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Story A: Theme & Brand Presets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                Theme &amp; Brand Presets
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
                Match your brand identity in one click
              </h2>
              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                Customize typography, card radii, and accent colors with live preview before publishing. Try switching presets below:
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {Object.entries(themePalettes).map(([key, palette]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setThemeDemo(key)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition-all duration-micro cursor-pointer ${
                      themeDemo === key
                        ? 'border-[#4F46E5] bg-white text-[#0F172A] shadow-card'
                        : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: palette.primary }}
                    />
                    <span className="truncate">{palette.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 cf-dot-grid rounded-2xl border border-[#E2E8F0] p-6 sm:p-10 flex justify-center">
              <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-elevated overflow-hidden">
                <div className="h-1.5 w-full transition-colors duration-micro" style={{ backgroundColor: currentTheme.primary }} />
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-[#0F172A]">
                      Workshop RSVP Form
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: currentTheme.soft, color: currentTheme.primary }}
                    >
                      {currentTheme.label}
                    </span>
                  </div>
                  <div className="h-10 rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center text-xs text-[#64748B]">
                    Full Name
                  </div>
                  <button
                    type="button"
                    className="w-full h-10 rounded-[10px] text-xs font-semibold text-white transition-colors duration-micro"
                    style={{ backgroundColor: currentTheme.primary }}
                  >
                    Confirm Registration
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Story B: Instant Publish & Zero-Friction Public Links */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-12 border-t border-[#E2E8F0]">
            <div className="lg:col-span-7 order-2 lg:order-1 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-card space-y-5">
              <div className="flex items-center justify-between">
                <Badge variant="success">Published</Badge>
                <span className="text-xs font-mono text-[#64748B]">No respondent login</span>
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                  Your form is live!
                </h3>
                <p className="text-xs text-[#64748B]">
                  Share this public link with respondents across desktop and mobile.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 min-w-0 h-10 rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center font-mono text-xs text-[#0F172A] truncate">
                  https://cloudforms.app/public/forms/client-onboarding
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setDemoCopied(true);
                    setTimeout(() => setDemoCopied(false), 1800);
                  }}
                  className="shrink-0 h-10 px-4 text-xs"
                >
                  {demoCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                Instant Distribution
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
                Publish once. Share anywhere without login friction.
              </h2>
              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                Every published form receives a unique, persistent public URL protected by Google reCAPTCHA v3 and server-side validation.
              </p>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 5. HOW CLOUDFORMS WORKS (Warm Stone Interactive Workflow) */}
      <section id="how-it-works" className="scroll-mt-20 py-20 lg:py-24 bg-[#F1F5F9] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">Workflow</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
              How CloudForms Works
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const active = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`text-left rounded-2xl border p-5 space-y-2.5 transition-all duration-micro cursor-pointer ${
                      active
                        ? 'border-[#4F46E5] bg-white shadow-card'
                        : 'border-[#E2E8F0] bg-white/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        active ? 'bg-[#4F46E5] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#918E85]">{step.num}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F172A]">{step.title}</h3>
                    <p className="text-xs text-[#64748B] leading-relaxed">{step.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#CBD5E1] bg-white p-6 sm:p-8 shadow-card flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#4F46E5]">
                    STEP {steps[activeStep].num} OF 04
                  </span>
                  <div className="flex gap-1">
                    {steps.map((s, i) => (
                      <span
                        key={s.num}
                        className={`h-1.5 rounded-full transition-all duration-panel ${
                          i <= activeStep ? 'w-5 bg-[#4F46E5]' : 'w-2 bg-[#E2E8F0]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                  {steps[activeStep].previewTitle}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {steps[activeStep].desc}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 font-mono text-xs text-[#0284C7] font-semibold">
                {steps[activeStep].previewMeta}
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 6. PRODUCT CAPABILITIES — 11 VALIDATED FIELD TYPES (Crisp White Band) */}
      <section id="field-types" className="scroll-mt-20 py-20 lg:py-24 bg-white border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                11 Validated Field Types
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
                Form Builder Capabilities
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
              {[
                { id: 'all', label: 'All (11)' },
                { id: 'text', label: 'Text & Contact' },
                { id: 'choice', label: 'Choices & Dates' },
                { id: 'verified', label: 'File & KYC' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFieldCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-micro cursor-pointer ${
                    fieldCategory === cat.id
                      ? 'bg-white text-[#0F172A] shadow-2xs border border-[#E2E8F0]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredFields.map((field) => {
              const Icon = field.icon;
              return (
                <div
                  key={field.name}
                  className={`rounded-xl border p-4 flex items-start gap-3 transition-colors duration-micro ${
                    field.protectedField
                      ? 'bg-[#F0F9FF]/60 border-[#0284C7]/30 text-[#0F172A]'
                      : 'bg-[#F8FAFC]/70 border-[#E2E8F0] text-[#0F172A]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold truncate">{field.name}</p>
                      {field.protectedField && (
                        <span className="rounded bg-[#F0F9FF] px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#10B981]">
                          AES-256
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] mt-0.5 leading-snug text-[#64748B]">
                      {field.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Use Cases Strip */}
          <div
            id="use-cases"
            className="scroll-mt-20 pt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]"
          >
            {useCases.map((uc) => {
              const Icon = uc.icon;
              return (
                <div key={uc.title} className="p-5 space-y-1.5">
                  <Icon className="w-4 h-4 text-[#0284C7]" />
                  <p className="text-xs font-bold text-[#0F172A]">{uc.title}</p>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">{uc.desc}</p>
                </div>
              );
            })}
          </div>
        </RevealBlock>
      </section>

      {/* 7. RESPONSE MANAGEMENT & EXCEL EXPORT SHOWCASE (Soft Sage Band) */}
      <section id="responses-export" className="scroll-mt-20 py-20 lg:py-24 bg-[#EEF4F0] border-b border-[#DCE6DF]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                Structured Data &amp; Exports
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
                Response Management &amp; Excel Export
              </h2>
              <p className="text-sm text-[#64748B]">
                PAN and Aadhaar remain masked by default; .xlsx exports neutralize spreadsheet formulas.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setResponseDemoScope('all')}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                    responseDemoScope === 'all' ? 'bg-[#F1F5F9] text-[#0F172A]' : 'text-[#64748B]'
                  }`}
                >
                  All Rows (3)
                </button>
                <button
                  type="button"
                  onClick={() => setResponseDemoScope('filtered')}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                    responseDemoScope === 'filtered' ? 'bg-[#F1F5F9] text-[#0F172A]' : 'text-[#64748B]'
                  }`}
                >
                  Verified Only (2)
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white">
                <Download className="w-3.5 h-3.5" />
                Export .xlsx
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE6DF] bg-white shadow-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Respondent</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold">PAN (Masked)</th>
                  <th className="py-3 px-4 font-semibold">Aadhaar (Masked)</th>
                  <th className="py-3 px-4 font-semibold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr>
                  <td className="py-3 px-4 font-medium text-[#0F172A]">Riya Kulkarni</td>
                  <td className="py-3 px-4 text-[#64748B]">riya@cloudregex.in</td>
                  <td className="py-3 px-4 font-mono text-[#10B981]">ABCDE****F</td>
                  <td className="py-3 px-4 font-mono text-[#10B981]">XXXX-XXXX-4821</td>
                  <td className="py-3 px-4 text-[#64748B]">Today, 10:14 AM</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-[#0F172A]">Karan Mehta</td>
                  <td className="py-3 px-4 text-[#64748B]">karan@acme.co</td>
                  <td className="py-3 px-4 font-mono text-[#10B981]">PQRSX****K</td>
                  <td className="py-3 px-4 font-mono text-[#10B981]">XXXX-XXXX-9012</td>
                  <td className="py-3 px-4 text-[#64748B]">Yesterday</td>
                </tr>
                {responseDemoScope === 'all' && (
                  <tr>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">Neha Joshi</td>
                    <td className="py-3 px-4 text-[#64748B]">neha@studio.dev</td>
                    <td className="py-3 px-4 font-mono text-[#918E85]">—</td>
                    <td className="py-3 px-4 font-mono text-[#918E85]">—</td>
                    <td className="py-3 px-4 text-[#64748B]">2 days ago</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </RevealBlock>
      </section>

      {/* 8. SECURITY & TRUST ARCHITECTURE (Deep Espresso-Charcoal Band) */}
      <section id="security" className="scroll-mt-20 py-20 lg:py-24 bg-[#1F1D18] text-[#F8FAFC]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                Security Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Engineered for sensitive data from input to Excel export
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0F172A] px-4 py-1.5 text-xs text-[#C7C2B8]">
              <ShieldCheck className="w-4 h-4 text-[#4F46E5]" />
              <span>Public Submission → Server Validation → Encrypted Storage</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10 overflow-hidden bg-[#0F172A]">
            {securityItems.map((sec, idx) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className={`p-6 space-y-2.5 ${idx >= 3 ? 'lg:border-t lg:border-white/10' : ''}`}
                >
                  <Icon className="w-5 h-5 text-[#4F46E5]" />
                  <h3 className="font-display text-base font-bold text-white">{sec.title}</h3>
                  <p className="text-xs text-[#C7C2B8] leading-relaxed">{sec.detail}</p>
                </div>
              );
            })}
          </div>
        </RevealBlock>
      </section>

      {/* 9. PRICING PREVIEW (Warm Paper Band) */}
      <section id="pricing" className="scroll-mt-20 py-20 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              Transparent Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
              Start free, upgrade when you need unlimited scale
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 flex flex-col justify-between space-y-6 shadow-card">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">Free</h3>
                  <Badge variant="secondary">Starter</Badge>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold text-[#0F172A]">₹0</span>
                  <span className="text-xs text-[#64748B]">/ forever</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#64748B]">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0" />5 lifetime form creations
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0" />All 11 validated field types
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0" />AES-256-GCM KYC encryption &amp; .xlsx export
                  </li>
                </ul>
              </div>
              <Button asChild variant="outline" className="w-full h-11 rounded-[11px] font-semibold">
                <Link to={startPath}>Start Free</Link>
              </Button>
            </div>

            <div className="cf-card-interactive cf-card-glow rounded-2xl border-2 border-[#4F46E5] bg-white p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">Pro</h3>
                  <Badge variant="brand">Unlimited</Badge>
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-4xl font-bold text-[#0F172A]">₹299</span>
                  <span className="text-xs text-[#64748B]">/ month</span>
                  <span className="text-xs text-[#64748B]">or</span>
                  <span className="font-display text-2xl font-bold text-[#4F46E5]">₹2,999</span>
                  <span className="text-xs text-[#64748B]">/ year</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#0F172A]">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />Unlimited form creations &amp; responses
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />Full custom branding &amp; theme presets
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />Priority email support
                  </li>
                </ul>
                <p className="text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-[#4F46E5] shrink-0 mt-0.5" />
                  <span>
                    One-time Razorpay Manual Payment is active now; AutoPay mandates remain pending merchant activation.
                  </span>
                </p>
              </div>
              <Button asChild className="w-full h-11 rounded-[11px] font-semibold">
                <Link to="/pricing">View Plans &amp; Upgrade</Link>
              </Button>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 10. FAQ + CLOSING EDITORIAL CTA */}
      <section id="faq" className="scroll-mt-20 py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-6">
            <div className="text-center space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">FAQ</p>
              <h2 className="font-display text-3xl font-semibold text-[#0F172A]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/50 divide-y divide-[#E2E8F0] overflow-hidden">
              {faqs.map((faq, idx) => {
                const isOpen = activeFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F1F5F9]/70 transition-colors duration-micro cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#0F172A]">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-micro ${
                          isOpen ? 'rotate-180 text-[#4F46E5]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-4 text-xs sm:text-sm text-[#64748B] leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            id="about"
            className="scroll-mt-20 rounded-2xl border border-[#E2E8F0] bg-[#EEF2FF] text-[#0F172A] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B85637]">
                CloudRegex Infotech Pvt Ltd
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Your Next Form Starts Here.
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Launch your first encrypted form in minutes with 5 free lifetime forms and instant Excel export.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button asChild size="lg" className="rounded-[11px] font-semibold">
                <Link to={startPath}>
                  Get Started Free
                  <Rocket className="ml-2 w-4 h-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-[11px] font-semibold">
                <Link to="/pricing">View Pricing</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 11. PREMIUM FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
