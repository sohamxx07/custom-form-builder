import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
} from 'lucide-react';
import Footer from '../components/Footer';

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [activeFaq, setActiveFaq] = useState(0);
  const [fieldCategory, setFieldCategory] = useState('all');
  const [showcaseTab, setShowcaseTab] = useState('studio');
  const [themeDemo, setThemeDemo] = useState('cyan');
  const [responseDemoScope, setResponseDemoScope] = useState('all');

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const startPath = isAuthenticated ? '/dashboard' : '/register';

  const trustHighlights = [
    {
      title: '5 Free Lifetime Forms',
      sub: 'No expiry on starter quota',
      icon: Layers,
      tone: 'bg-[#D97757]/15 text-[#D97757]',
    },
    {
      title: '11 Validated Field Types',
      sub: 'Text, choice, file & KYC',
      icon: Sliders,
      tone: 'bg-[#4D766B]/15 text-[#4D766B]',
    },
    {
      title: 'AES-256-GCM Protection',
      sub: 'PAN & Aadhaar encrypted',
      icon: ShieldCheck,
      tone: 'bg-[#368467]/15 text-[#368467]',
    },
    {
      title: 'Excel Export',
      sub: 'Clean .xlsx workbooks',
      icon: FileSpreadsheet,
      tone: 'bg-[#B98137]/15 text-[#B98137]',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create Form',
      desc: 'Set your form title and respondent instructions inside your CloudForms workspace.',
      icon: SquarePen,
    },
    {
      num: '02',
      title: 'Design & Preview',
      desc: 'Add 11 validated fields, reorder them, configure rules, and preview live themes.',
      icon: Palette,
    },
    {
      num: '03',
      title: 'Publish Link',
      desc: 'Activate publishing and copy a clean public URL ready for desktop and mobile.',
      icon: Share2,
    },
    {
      num: '04',
      title: 'Track & Export',
      desc: 'Review structured submissions, filter responses, and export Excel (.xlsx) sheets.',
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

  const featureMatrix = [
    {
      title: 'Visual Form Studio',
      desc: 'Full-viewport 3-pane workspace with drag-and-drop field library, live paper canvas, and instant property inspector.',
      icon: Sliders,
      tag: 'Studio',
    },
    {
      title: 'Theme & Brand Presets',
      desc: 'Switch between curated typography and color palettes—Aurora Cyan, Midnight Navy, Emerald, or Slate.',
      icon: Palette,
      tag: 'Design',
    },
    {
      title: 'Zero-Friction Public Links',
      desc: 'Publish once and collect submissions on desktop or mobile without requiring respondents to create an account.',
      icon: Share2,
      tag: 'Distribution',
    },
    {
      title: 'Response Management & Excel Export',
      desc: 'Inspect structured records in a slide-over drawer, filter by timeframe, and download formula-safe .xlsx workbooks.',
      icon: FileSpreadsheet,
      tag: 'Analytics',
    },
  ];

  const useCases = [
    {
      title: 'Feedback Forms',
      desc: 'Product reviews, post-event surveys, and customer satisfaction loops.',
      icon: MessageSquare,
    },
    {
      title: 'Registrations',
      desc: 'Workshops, campus admissions, and hackathon sign-ups.',
      icon: UserPlus,
    },
    {
      title: 'Surveys',
      desc: 'Structured research questionnaires with clean choice controls.',
      icon: ClipboardList,
    },
    {
      title: 'Client Intake',
      desc: 'Agency onboarding briefs and project requirement checklists.',
      icon: Briefcase,
    },
    {
      title: 'Verified KYC',
      desc: 'Encrypted PAN, Aadhaar, and document upload collection.',
      icon: ShieldCheck,
    },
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
    cyan: { label: 'Brand Teal', primary: '#D97757', soft: 'rgba(217,119,87,0.16)' },
    emerald: { label: 'Emerald Mint', primary: '#368467', soft: 'rgba(53,201,138,0.16)' },
    slate: { label: 'Electric Blue', primary: '#4D766B', soft: 'rgba(77,118,107,0.16)' },
    amber: { label: 'Warm Amber', primary: '#B98137', soft: 'rgba(233,180,91,0.16)' },
  };
  const currentTheme = themePalettes[themeDemo];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F5F0] text-[#292720] overflow-x-clip">
      {/* 1. DARK PREMIUM EDITORIAL HERO */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-28 border-b border-[#E7E3DA]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-[460px] w-[460px] rounded-full blur-3xl opacity-20"
          style={{ background: 'radial-gradient(circle, #D97757 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-10 h-[360px] w-[360px] rounded-full blur-3xl opacity-15"
          style={{ background: 'radial-gradient(circle, #4D766B 0%, transparent 70%)' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D97757]/30 bg-[#D97757]/10 px-3.5 py-1.5 text-xs font-semibold text-[#D97757]">
              <Sparkles className="w-3.5 h-3.5 text-[#D97757]" />
              <span>CloudForms by CloudRegex Infotech Pvt Ltd</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06] text-[#292720]">
              Create Forms.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#292720] via-[#D97757] to-[#4D766B]">
                Collect Responses.
              </span>{' '}
              Manage Everything.
            </h1>

            <p className="text-base sm:text-lg text-[#68665F] leading-relaxed max-w-xl mx-auto lg:mx-0">
              Design validated forms in a flush 3-pane studio, protect KYC data with AES-256-GCM encryption, publish instant share links, and export clean Excel workbooks.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Button asChild size="lg" className="w-full sm:w-auto h-12 px-7 rounded-xl">
                <Link to={startPath}>
                  Create Your First Form
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto h-12 px-6 rounded-xl"
              >
                <a href="#features">Explore Features</a>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs text-[#68665F]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D97757]" />5 free lifetime forms
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D97757]" />No respondent login required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D97757]" />Genuine .xlsx Excel export
              </span>
            </div>
          </div>

          {/* Right Architectural Dark Studio Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#E7E3DA] bg-[#F1EFE9] shadow-[0_24px_60px_rgba(41,39,32,0.12)] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#E7E3DA] bg-[#F7F5F0]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C45C55]/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B98137]/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#368467]/80" />
                  <span className="ml-2 text-[11px] font-mono text-[#68665F]">
                    studio / client-intake-kyc
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#368467]/15 border border-[#368467]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#368467]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#368467]" />
                  Published
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 cf-dot-grid">
                <div className="sm:col-span-8 p-5">
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#E7E3DA] shadow-lg overflow-hidden">
                    <div className="h-1 w-full bg-[#D97757]" />
                    <div className="p-4 space-y-3">
                      <div>
                        <p className="font-display text-sm font-bold text-[#292720]">
                          Client Onboarding &amp; KYC
                        </p>
                        <p className="text-[11px] text-[#68665F]">
                          Verified intake with encrypted PAN validation
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 py-2">
                        <p className="text-[10px] font-semibold text-[#68665F]">Full Name *</p>
                        <p className="text-xs text-[#292720] mt-0.5">Aarav Deshmukh</p>
                      </div>

                      <div className="rounded-lg border border-[#D97757]/60 bg-[#D97757]/10 px-3 py-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold text-[#D97757]">
                            PAN Card Number *
                          </span>
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono font-semibold text-[#368467] bg-[#F7F5F0] px-1.5 py-0.5 rounded border border-[#E7E3DA]">
                            <Lock className="w-2.5 h-2.5 text-[#D97757]" />
                            AES-256
                          </span>
                        </div>
                        <p className="text-xs font-mono text-[#292720] mt-1">ABCDE1234F</p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-[#68665F]">3 fields · reCAPTCHA v3</span>
                        <span className="inline-flex items-center rounded-lg bg-[#D97757] px-3 py-1 text-[11px] font-semibold text-white">
                          Submit Form
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-4 bg-[#F1EFE9] border-t sm:border-t-0 sm:border-l border-[#E7E3DA] p-4 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#68665F]">
                    Field Inspector
                  </p>
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-md bg-[#FFFFFF] border border-[#E7E3DA] px-2.5 py-1.5">
                      <span className="text-[9px] uppercase text-[#68665F] block">Type</span>
                      <span className="font-semibold text-[#292720]">PAN Card (KYC)</span>
                    </div>
                    <div className="rounded-md bg-[#FFFFFF] border border-[#E7E3DA] px-2.5 py-1.5">
                      <span className="text-[9px] uppercase text-[#68665F] block">Storage</span>
                      <span className="font-mono text-[#D97757] font-semibold">Encrypted + Masked</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[#68665F]">Required</span>
                      <span className="inline-block w-7 h-4 rounded-full bg-[#D97757] relative">
                        <span className="absolute right-0.5 top-0.5 w-3 h-3 rounded-full bg-[#F7F5F0]" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HAIRLINE TRUST STRIP */}
      <section className="bg-[#F1EFE9] border-b border-[#E7E3DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]">
            {trustHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5 py-5 sm:px-5 first:sm:pl-0 last:sm:pr-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#292720]">{item.title}</p>
                    <p className="text-xs text-[#68665F]">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE TABBED PRODUCT SHOWCASE */}
      <section id="responses-export" className="scroll-mt-20 py-20 bg-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">
                Product Walkthrough
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#292720] tracking-tight">
                One cohesive workspace from build to Response Management &amp; Excel Export
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#FFFFFF] p-1.5 border border-[#E7E3DA]">
              {[
                { id: 'studio', label: 'Form Studio' },
                { id: 'themes', label: 'Custom Themes' },
                { id: 'sharing', label: 'Public Links' },
                { id: 'responses', label: 'Response Management & Excel Export' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShowcaseTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-micro cursor-pointer ${
                    showcaseTab === tab.id
                      ? 'bg-[#D97757] text-white'
                      : 'text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E3DA] bg-[#F1EFE9] overflow-hidden shadow-[0_20px_50px_rgba(41,39,32,0.08)]">
            {showcaseTab === 'studio' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E7E3DA]">
                <div className="lg:col-span-3 p-5 bg-[#F7F5F0] space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#68665F]">
                    Field Library
                  </p>
                  {['Short Text', 'Email', 'Dropdown', 'File Upload', 'PAN Card', 'Aadhaar'].map((f) => (
                    <div
                      key={f}
                      className="flex items-center justify-between rounded-lg border border-[#E7E3DA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#292720]"
                    >
                      <span>{f}</span>
                      <Plus className="w-3.5 h-3.5 text-[#D97757]" />
                    </div>
                  ))}
                </div>
                <div className="lg:col-span-6 p-6 sm:p-8 cf-dot-grid flex items-center justify-center">
                  <div className="w-full max-w-md rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] shadow-lg overflow-hidden">
                    <div className="h-1 bg-[#D97757]" />
                    <div className="p-5 space-y-3">
                      <h3 className="font-display text-base font-bold text-[#292720]">
                        Campus Placement Registration
                      </h3>
                      <div className="rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] p-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-[#292720]">Student Email *</p>
                          <p className="text-[11px] text-[#68665F]">you@college.edu</p>
                        </div>
                        <GripVertical className="w-4 h-4 text-[#68665F]/60" />
                      </div>
                      <div className="rounded-lg border border-[#D97757]/50 bg-[#D97757]/10 p-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-[#D97757]">Resume Upload (PDF) *</p>
                          <p className="text-[11px] text-[#68665F]">Max 5 MB · Server-validated</p>
                        </div>
                        <FileUp className="w-4 h-4 text-[#D97757]" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-3 p-5 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#68665F]">
                    Properties
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg bg-[#FFFFFF] border border-[#E7E3DA] p-2.5">
                      <span className="text-[10px] text-[#68665F] block">Label</span>
                      <span className="font-semibold text-[#292720]">Resume Upload (PDF)</span>
                    </div>
                    <div className="rounded-lg bg-[#FFFFFF] border border-[#E7E3DA] p-2.5">
                      <span className="text-[10px] text-[#68665F] block">Validation</span>
                      <span className="font-mono text-[#D97757] font-semibold">PDF / PNG / JPG</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'themes' && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#292720]">
                    Instant Theme &amp; Accent Switching
                  </h3>
                  <p className="text-sm text-[#68665F] leading-relaxed">
                    Match your organization&apos;s identity with live preset previews across the public form canvas, headers, and submit buttons.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    {Object.entries(themePalettes).map(([key, palette]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setThemeDemo(key)}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition-all duration-micro cursor-pointer ${
                          themeDemo === key
                            ? 'border-[#D97757] bg-[#FFFFFF] text-[#292720]'
                            : 'border-[#E7E3DA] bg-[#F7F5F0] text-[#68665F] hover:border-[#D97757]/40 hover:text-[#292720]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: palette.primary }}
                        />
                        <span>{palette.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-7 cf-dot-grid rounded-xl border border-[#E7E3DA] p-6 flex justify-center">
                  <div className="w-full max-w-md rounded-xl bg-[#FFFFFF] border border-[#E7E3DA] shadow-lg overflow-hidden">
                    <div className="h-1.5 w-full" style={{ backgroundColor: currentTheme.primary }} />
                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-[#292720]">
                          Workshop RSVP Form
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: currentTheme.soft, color: currentTheme.primary }}
                        >
                          {currentTheme.label}
                        </span>
                      </div>
                      <div className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 flex items-center text-xs text-[#68665F]">
                        Full Name
                      </div>
                      <button
                        type="button"
                        className="w-full h-9 rounded-lg text-xs font-semibold text-white"
                        style={{ backgroundColor: currentTheme.primary }}
                      >
                        Confirm Registration
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'sharing' && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#292720]">
                    Shareable Public URLs Without Login Friction
                  </h3>
                  <p className="text-sm text-[#68665F] leading-relaxed">
                    Publish any form in one click. Respondents open a clean, responsive form directly in their browser with Google reCAPTCHA v3 bot defense.
                  </p>
                  <div className="flex items-center justify-between rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] px-3.5 py-2.5">
                    <span className="font-mono text-xs text-[#D97757] truncate">
                      https://cloudforms.app/public/forms/client-onboarding
                    </span>
                    <ExternalLink className="w-4 h-4 text-[#D97757] shrink-0 ml-2" />
                  </div>
                </div>
                <div className="lg:col-span-7 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-5 flex items-center justify-center">
                  <div className="w-full max-w-sm rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#292720]">Public Form View</span>
                      <Badge variant="success" className="text-[10px]">Live</Badge>
                    </div>
                    <div className="h-2 w-2/3 rounded bg-[#F1EFE9]" />
                    <div className="h-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0]" />
                    <div className="h-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0]" />
                    <div className="h-8 rounded-lg bg-[#D97757] text-white text-xs font-semibold flex items-center justify-center">
                      Submit Response
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'responses' && (
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#292720]">
                      Response Management &amp; Excel Export
                    </h3>
                    <p className="text-xs text-[#68665F]">
                      PAN and Aadhaar remain masked by default; .xlsx exports neutralize spreadsheet formulas.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('all')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          responseDemoScope === 'all' ? 'bg-[#FFFFFF] text-[#292720]' : 'text-[#68665F]'
                        }`}
                      >
                        All Rows (3)
                      </button>
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('filtered')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          responseDemoScope === 'filtered' ? 'bg-[#FFFFFF] text-[#292720]' : 'text-[#68665F]'
                        }`}
                      >
                        Verified Only (2)
                      </button>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3 py-1.5 text-xs font-semibold text-white">
                      <Download className="w-3.5 h-3.5" />
                      Export .xlsx
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E7E3DA] overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F5F0] border-b border-[#E7E3DA] text-[#68665F]">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Respondent</th>
                        <th className="py-2.5 px-4 font-semibold">Email</th>
                        <th className="py-2.5 px-4 font-semibold">PAN (Masked)</th>
                        <th className="py-2.5 px-4 font-semibold">Aadhaar (Masked)</th>
                        <th className="py-2.5 px-4 font-semibold">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E3DA]">
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#292720]">Riya Kulkarni</td>
                        <td className="py-2.5 px-4 text-[#68665F]">riya@cloudregex.in</td>
                        <td className="py-2.5 px-4 font-mono text-[#D97757]">ABCDE****F</td>
                        <td className="py-2.5 px-4 font-mono text-[#D97757]">XXXX-XXXX-4821</td>
                        <td className="py-2.5 px-4 text-[#68665F]">Today, 10:14 AM</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#292720]">Karan Mehta</td>
                        <td className="py-2.5 px-4 text-[#68665F]">karan@acme.co</td>
                        <td className="py-2.5 px-4 font-mono text-[#D97757]">PQRSX****K</td>
                        <td className="py-2.5 px-4 font-mono text-[#D97757]">XXXX-XXXX-9012</td>
                        <td className="py-2.5 px-4 text-[#68665F]">Yesterday</td>
                      </tr>
                      {responseDemoScope === 'all' && (
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-[#292720]">Neha Joshi</td>
                          <td className="py-2.5 px-4 text-[#68665F]">neha@studio.dev</td>
                          <td className="py-2.5 px-4 font-mono text-[#68665F]/60">—</td>
                          <td className="py-2.5 px-4 font-mono text-[#68665F]/60">—</td>
                          <td className="py-2.5 px-4 text-[#68665F]">2 days ago</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. FLUSH HAIRLINE-GRID FEATURE MATRIX */}
      <section id="features" className="scroll-mt-20 py-20 bg-[#F1EFE9] border-y border-[#E7E3DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">
              Core Architecture
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#292720] tracking-tight">
              Built like a modern SaaS studio, not a generic template
            </h2>
          </div>

          <div className="rounded-2xl border border-[#E7E3DA] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E7E3DA] overflow-hidden bg-[#FFFFFF]">
            {featureMatrix.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`p-7 sm:p-8 space-y-3 ${
                    idx >= 2 ? 'md:border-t md:border-[#E7E3DA]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#D97757]/15 text-[#D97757] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#68665F]">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#292720]">{item.title}</h3>
                  <p className="text-sm text-[#68665F] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. WORKFLOW & 11-FIELD GALLERY */}
      <section id="how-it-works" className="scroll-mt-20 py-20 bg-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">Workflow</p>
              <h2 className="font-display text-3xl font-bold text-[#292720] tracking-tight">
                How CloudForms Works
              </h2>
            </div>

            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FFFFFF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#D97757]/15 text-[#D97757] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#68665F]/70">{step.num}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#292720]">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-[#68665F] leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div id="field-types" className="scroll-mt-20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">
                  11 Validated Field Types
                </p>
                <h2 className="font-display text-3xl font-bold text-[#292720] tracking-tight">
                  Form Builder Capabilities
                </h2>
              </div>

              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#FFFFFF] p-1 border border-[#E7E3DA]">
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
                        ? 'bg-[#D97757] text-white'
                        : 'text-[#68665F] hover:text-[#292720]'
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
                        ? 'bg-[#F1EFE9] border-[#D97757]/40 text-[#292720]'
                        : 'bg-[#FFFFFF] border-[#E7E3DA] text-[#292720]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#F7F5F0] border border-[#E7E3DA] text-[#D97757] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold truncate">{field.name}</p>
                        {field.protectedField && (
                          <span className="rounded bg-[#D97757]/15 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#D97757]">
                            AES-256
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] mt-0.5 leading-snug text-[#68665F]">
                        {field.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. USE CASES & PRICING PREVIEW */}
      <section className="py-20 bg-[#F1EFE9] border-t border-[#E7E3DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div
            id="use-cases"
            className="scroll-mt-20 rounded-2xl border border-[#E7E3DA] bg-[#FFFFFF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]"
          >
            {useCases.map((uc) => {
              const Icon = uc.icon;
              return (
                <div key={uc.title} className="p-5 space-y-2">
                  <Icon className="w-4 h-4 text-[#D97757]" />
                  <p className="text-xs font-bold text-[#292720]">{uc.title}</p>
                  <p className="text-[11px] text-[#68665F] leading-relaxed">{uc.desc}</p>
                </div>
              );
            })}
          </div>

          <div id="pricing" className="scroll-mt-20 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">
                Transparent Pricing
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#292720] tracking-tight">
                Start free, upgrade when you need unlimited scale
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="rounded-2xl border border-[#E7E3DA] bg-[#FFFFFF] p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-[#292720]">Free</h3>
                    <Badge variant="secondary">Starter</Badge>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-bold text-[#292720]">₹0</span>
                    <span className="text-xs text-[#68665F]">/ forever</span>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-[#68665F]">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />5 lifetime form creations
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />All 11 validated field types
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />AES-256-GCM KYC encryption &amp; .xlsx export
                    </li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full h-11 rounded-xl font-semibold">
                  <Link to={startPath}>Start Free</Link>
                </Button>
              </div>

              <div className="rounded-2xl border border-[#D97757]/60 bg-[#FFFFFF] p-7 flex flex-col justify-between space-y-6 shadow-[0_12px_36px_rgba(217,119,87,0.12)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-[#292720]">Pro</h3>
                    <Badge variant="cyan">Unlimited</Badge>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-4xl font-bold text-[#292720]">₹299</span>
                    <span className="text-xs text-[#68665F]">/ month</span>
                    <span className="text-xs text-[#68665F]">or</span>
                    <span className="font-display text-2xl font-bold text-[#D97757]">₹2,999</span>
                    <span className="text-xs text-[#68665F]">/ year</span>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-[#292720]/90">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />Unlimited form creations &amp; responses
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />Full custom branding &amp; theme presets
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#D97757] shrink-0" />Priority email support
                    </li>
                  </ul>
                  <p className="text-[11px] text-[#68665F] bg-[#F7F5F0] border border-[#E7E3DA] rounded-lg px-3 py-2 flex items-start gap-2">
                    <Info className="w-3.5 h-3.5 text-[#D97757] shrink-0 mt-0.5" />
                    <span>
                      One-time Razorpay Manual Payment is active now; AutoPay mandates remain pending merchant activation.
                    </span>
                  </p>
                </div>
                <Button asChild className="w-full h-11 rounded-xl font-semibold">
                  <Link to="/pricing">View Plans &amp; Upgrade</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. SECURITY ARCHITECTURE BAND */}
      <section id="security" className="scroll-mt-20 py-20 bg-[#F7F5F0] border-t border-[#E7E3DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">
                Security Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#292720]">
                Engineered for sensitive data from input to Excel export
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DA] bg-[#FFFFFF] px-3.5 py-1.5 text-xs text-[#68665F]">
              <ShieldCheck className="w-4 h-4 text-[#D97757]" />
              <span>Public Submission → Server Validation → Encrypted Storage</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-[#E7E3DA] divide-y md:divide-y-0 md:divide-x divide-[#E7E3DA] overflow-hidden bg-[#FFFFFF]">
            {securityItems.map((sec, idx) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className={`p-6 space-y-2.5 ${idx >= 3 ? 'lg:border-t lg:border-[#E7E3DA]' : ''}`}
                >
                  <Icon className="w-5 h-5 text-[#D97757]" />
                  <h3 className="font-display text-sm font-bold text-[#292720]">{sec.title}</h3>
                  <p className="text-xs text-[#68665F] leading-relaxed">{sec.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION + ABOUT + FINAL CTA */}
      <section id="faq" className="scroll-mt-20 py-20 bg-[#F1EFE9] border-t border-[#E7E3DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-6">
            <div className="text-center space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97757]">FAQ</p>
              <h2 className="font-display text-3xl font-bold text-[#292720]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="rounded-2xl border border-[#E7E3DA] bg-[#FFFFFF] divide-y divide-[#E7E3DA] overflow-hidden">
              {faqs.map((faq, idx) => {
                const isOpen = activeFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F1EFE9]/60 transition-colors duration-micro cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#292720]">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#68665F] shrink-0 transition-transform duration-micro ${
                          isOpen ? 'rotate-180 text-[#D97757]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-4 text-xs sm:text-sm text-[#68665F] leading-relaxed">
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
            className="scroll-mt-20 rounded-2xl border border-[#E7E3DA] bg-gradient-to-br from-[#FFFFFF] to-[#F7F5F0] text-[#292720] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97757]">
                CloudRegex Infotech Pvt Ltd
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Your Next Form Starts Here.
              </h2>
              <p className="text-xs sm:text-sm text-[#68665F] leading-relaxed">
                Launch your first encrypted form in minutes with 5 free lifetime forms and instant Excel export.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button asChild size="lg" className="rounded-xl font-semibold">
                <Link to={startPath}>
                  Get Started Free
                  <Rocket className="ml-2 w-4 h-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-xl font-semibold">
                <Link to="/pricing">View Pricing</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
