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
      tone: 'bg-[#45CDBB]/15 text-[#45CDBB]',
    },
    {
      title: '11 Validated Field Types',
      sub: 'Text, choice, file & KYC',
      icon: Sliders,
      tone: 'bg-[#6D9EFF]/15 text-[#6D9EFF]',
    },
    {
      title: 'AES-256-GCM Protection',
      sub: 'PAN & Aadhaar encrypted',
      icon: ShieldCheck,
      tone: 'bg-[#35C98A]/15 text-[#35C98A]',
    },
    {
      title: 'Excel Export',
      sub: 'Clean .xlsx workbooks',
      icon: FileSpreadsheet,
      tone: 'bg-[#E9B45B]/15 text-[#E9B45B]',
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
    cyan: { label: 'Brand Teal', primary: '#45CDBB', soft: 'rgba(69,205,187,0.16)' },
    emerald: { label: 'Emerald Mint', primary: '#35C98A', soft: 'rgba(53,201,138,0.16)' },
    slate: { label: 'Electric Blue', primary: '#6D9EFF', soft: 'rgba(109,158,255,0.16)' },
    amber: { label: 'Warm Amber', primary: '#E9B45B', soft: 'rgba(233,180,91,0.16)' },
  };
  const currentTheme = themePalettes[themeDemo];

  return (
    <div className="flex flex-col min-h-screen bg-[#0B1220] text-[#F4F7FB] overflow-x-clip">
      {/* 1. DARK PREMIUM EDITORIAL HERO */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-28 border-b border-[#29374A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-[460px] w-[460px] rounded-full blur-3xl opacity-20"
          style={{ background: 'radial-gradient(circle, #45CDBB 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-10 h-[360px] w-[360px] rounded-full blur-3xl opacity-15"
          style={{ background: 'radial-gradient(circle, #6D9EFF 0%, transparent 70%)' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#45CDBB]/30 bg-[#45CDBB]/10 px-3.5 py-1.5 text-xs font-semibold text-[#45CDBB]">
              <Sparkles className="w-3.5 h-3.5 text-[#45CDBB]" />
              <span>CloudForms by CloudRegex Infotech Pvt Ltd</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06] text-[#F4F7FB]">
              Create Forms.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F4F7FB] via-[#45CDBB] to-[#6D9EFF]">
                Collect Responses.
              </span>{' '}
              Manage Everything.
            </h1>

            <p className="text-base sm:text-lg text-[#9AA9BC] leading-relaxed max-w-xl mx-auto lg:mx-0">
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

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs text-[#9AA9BC]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#45CDBB]" />5 free lifetime forms
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#45CDBB]" />No respondent login required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#45CDBB]" />Genuine .xlsx Excel export
              </span>
            </div>
          </div>

          {/* Right Architectural Dark Studio Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#29374A] bg-[#101A2B] shadow-[0_24px_60px_rgba(0,0,0,0.6)] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#29374A] bg-[#0B1220]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EF747B]/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E9B45B]/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#35C98A]/80" />
                  <span className="ml-2 text-[11px] font-mono text-[#9AA9BC]">
                    studio / client-intake-kyc
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#35C98A]/15 border border-[#35C98A]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#35C98A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#35C98A]" />
                  Published
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 cf-dot-grid">
                <div className="sm:col-span-8 p-5">
                  <div className="rounded-xl bg-[#151F30] border border-[#29374A] shadow-lg overflow-hidden">
                    <div className="h-1 w-full bg-[#45CDBB]" />
                    <div className="p-4 space-y-3">
                      <div>
                        <p className="font-display text-sm font-bold text-[#F4F7FB]">
                          Client Onboarding &amp; KYC
                        </p>
                        <p className="text-[11px] text-[#9AA9BC]">
                          Verified intake with encrypted PAN validation
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#29374A] bg-[#0B1220] px-3 py-2">
                        <p className="text-[10px] font-semibold text-[#9AA9BC]">Full Name *</p>
                        <p className="text-xs text-[#F4F7FB] mt-0.5">Aarav Deshmukh</p>
                      </div>

                      <div className="rounded-lg border border-[#45CDBB]/60 bg-[#45CDBB]/10 px-3 py-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold text-[#45CDBB]">
                            PAN Card Number *
                          </span>
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono font-semibold text-[#35C98A] bg-[#0B1220] px-1.5 py-0.5 rounded border border-[#29374A]">
                            <Lock className="w-2.5 h-2.5 text-[#45CDBB]" />
                            AES-256
                          </span>
                        </div>
                        <p className="text-xs font-mono text-[#F4F7FB] mt-1">ABCDE1234F</p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-[#9AA9BC]">3 fields · reCAPTCHA v3</span>
                        <span className="inline-flex items-center rounded-lg bg-[#45CDBB] px-3 py-1 text-[11px] font-semibold text-[#0B1220]">
                          Submit Form
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-4 bg-[#101A2B] border-t sm:border-t-0 sm:border-l border-[#29374A] p-4 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9AA9BC]">
                    Field Inspector
                  </p>
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-md bg-[#151F30] border border-[#29374A] px-2.5 py-1.5">
                      <span className="text-[9px] uppercase text-[#9AA9BC] block">Type</span>
                      <span className="font-semibold text-[#F4F7FB]">PAN Card (KYC)</span>
                    </div>
                    <div className="rounded-md bg-[#151F30] border border-[#29374A] px-2.5 py-1.5">
                      <span className="text-[9px] uppercase text-[#9AA9BC] block">Storage</span>
                      <span className="font-mono text-[#45CDBB] font-semibold">Encrypted + Masked</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[#9AA9BC]">Required</span>
                      <span className="inline-block w-7 h-4 rounded-full bg-[#45CDBB] relative">
                        <span className="absolute right-0.5 top-0.5 w-3 h-3 rounded-full bg-[#0B1220]" />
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
      <section className="bg-[#101A2B] border-b border-[#29374A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#29374A]">
            {trustHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5 py-5 sm:px-5 first:sm:pl-0 last:sm:pr-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#F4F7FB]">{item.title}</p>
                    <p className="text-xs text-[#9AA9BC]">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE TABBED PRODUCT SHOWCASE */}
      <section id="responses-export" className="scroll-mt-20 py-20 bg-[#0B1220]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">
                Product Walkthrough
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F7FB] tracking-tight">
                One cohesive workspace from build to Response Management &amp; Excel Export
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#151F30] p-1.5 border border-[#29374A]">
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
                      ? 'bg-[#45CDBB] text-[#0B1220]'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#29374A] bg-[#101A2B] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            {showcaseTab === 'studio' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#29374A]">
                <div className="lg:col-span-3 p-5 bg-[#0B1220] space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9AA9BC]">
                    Field Library
                  </p>
                  {['Short Text', 'Email', 'Dropdown', 'File Upload', 'PAN Card', 'Aadhaar'].map((f) => (
                    <div
                      key={f}
                      className="flex items-center justify-between rounded-lg border border-[#29374A] bg-[#151F30] px-3 py-2 text-xs font-medium text-[#F4F7FB]"
                    >
                      <span>{f}</span>
                      <Plus className="w-3.5 h-3.5 text-[#45CDBB]" />
                    </div>
                  ))}
                </div>
                <div className="lg:col-span-6 p-6 sm:p-8 cf-dot-grid flex items-center justify-center">
                  <div className="w-full max-w-md rounded-xl border border-[#29374A] bg-[#151F30] shadow-lg overflow-hidden">
                    <div className="h-1 bg-[#45CDBB]" />
                    <div className="p-5 space-y-3">
                      <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                        Campus Placement Registration
                      </h3>
                      <div className="rounded-lg border border-[#29374A] bg-[#0B1220] p-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-[#F4F7FB]">Student Email *</p>
                          <p className="text-[11px] text-[#9AA9BC]">you@college.edu</p>
                        </div>
                        <GripVertical className="w-4 h-4 text-[#9AA9BC]/60" />
                      </div>
                      <div className="rounded-lg border border-[#45CDBB]/50 bg-[#45CDBB]/10 p-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-[#45CDBB]">Resume Upload (PDF) *</p>
                          <p className="text-[11px] text-[#9AA9BC]">Max 5 MB · Server-validated</p>
                        </div>
                        <FileUp className="w-4 h-4 text-[#45CDBB]" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-3 p-5 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9AA9BC]">
                    Properties
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg bg-[#151F30] border border-[#29374A] p-2.5">
                      <span className="text-[10px] text-[#9AA9BC] block">Label</span>
                      <span className="font-semibold text-[#F4F7FB]">Resume Upload (PDF)</span>
                    </div>
                    <div className="rounded-lg bg-[#151F30] border border-[#29374A] p-2.5">
                      <span className="text-[10px] text-[#9AA9BC] block">Validation</span>
                      <span className="font-mono text-[#45CDBB] font-semibold">PDF / PNG / JPG</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'themes' && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#F4F7FB]">
                    Instant Theme &amp; Accent Switching
                  </h3>
                  <p className="text-sm text-[#9AA9BC] leading-relaxed">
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
                            ? 'border-[#45CDBB] bg-[#151F30] text-[#F4F7FB]'
                            : 'border-[#29374A] bg-[#0B1220] text-[#9AA9BC] hover:border-[#45CDBB]/40 hover:text-[#F4F7FB]'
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
                <div className="lg:col-span-7 cf-dot-grid rounded-xl border border-[#29374A] p-6 flex justify-center">
                  <div className="w-full max-w-md rounded-xl bg-[#151F30] border border-[#29374A] shadow-lg overflow-hidden">
                    <div className="h-1.5 w-full" style={{ backgroundColor: currentTheme.primary }} />
                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-[#F4F7FB]">
                          Workshop RSVP Form
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: currentTheme.soft, color: currentTheme.primary }}
                        >
                          {currentTheme.label}
                        </span>
                      </div>
                      <div className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 flex items-center text-xs text-[#9AA9BC]">
                        Full Name
                      </div>
                      <button
                        type="button"
                        className="w-full h-9 rounded-lg text-xs font-semibold text-[#0B1220]"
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
                  <h3 className="font-display text-xl font-bold text-[#F4F7FB]">
                    Shareable Public URLs Without Login Friction
                  </h3>
                  <p className="text-sm text-[#9AA9BC] leading-relaxed">
                    Publish any form in one click. Respondents open a clean, responsive form directly in their browser with Google reCAPTCHA v3 bot defense.
                  </p>
                  <div className="flex items-center justify-between rounded-xl border border-[#29374A] bg-[#0B1220] px-3.5 py-2.5">
                    <span className="font-mono text-xs text-[#45CDBB] truncate">
                      https://cloudforms.app/public/forms/client-onboarding
                    </span>
                    <ExternalLink className="w-4 h-4 text-[#45CDBB] shrink-0 ml-2" />
                  </div>
                </div>
                <div className="lg:col-span-7 rounded-xl border border-[#29374A] bg-[#0B1220] p-5 flex items-center justify-center">
                  <div className="w-full max-w-sm rounded-xl border border-[#29374A] bg-[#151F30] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#F4F7FB]">Public Form View</span>
                      <Badge variant="success" className="text-[10px]">Live</Badge>
                    </div>
                    <div className="h-2 w-2/3 rounded bg-[#1B293B]" />
                    <div className="h-8 rounded-lg border border-[#29374A] bg-[#0B1220]" />
                    <div className="h-8 rounded-lg border border-[#29374A] bg-[#0B1220]" />
                    <div className="h-8 rounded-lg bg-[#45CDBB] text-[#0B1220] text-xs font-semibold flex items-center justify-center">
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
                    <h3 className="font-display text-lg font-bold text-[#F4F7FB]">
                      Response Management &amp; Excel Export
                    </h3>
                    <p className="text-xs text-[#9AA9BC]">
                      PAN and Aadhaar remain masked by default; .xlsx exports neutralize spreadsheet formulas.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#29374A] bg-[#0B1220] p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('all')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          responseDemoScope === 'all' ? 'bg-[#151F30] text-[#F4F7FB]' : 'text-[#9AA9BC]'
                        }`}
                      >
                        All Rows (3)
                      </button>
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('filtered')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          responseDemoScope === 'filtered' ? 'bg-[#151F30] text-[#F4F7FB]' : 'text-[#9AA9BC]'
                        }`}
                      >
                        Verified Only (2)
                      </button>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#45CDBB] px-3 py-1.5 text-xs font-semibold text-[#0B1220]">
                      <Download className="w-3.5 h-3.5" />
                      Export .xlsx
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#29374A] overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B1220] border-b border-[#29374A] text-[#9AA9BC]">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Respondent</th>
                        <th className="py-2.5 px-4 font-semibold">Email</th>
                        <th className="py-2.5 px-4 font-semibold">PAN (Masked)</th>
                        <th className="py-2.5 px-4 font-semibold">Aadhaar (Masked)</th>
                        <th className="py-2.5 px-4 font-semibold">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#29374A]">
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#F4F7FB]">Riya Kulkarni</td>
                        <td className="py-2.5 px-4 text-[#9AA9BC]">riya@cloudregex.in</td>
                        <td className="py-2.5 px-4 font-mono text-[#45CDBB]">ABCDE****F</td>
                        <td className="py-2.5 px-4 font-mono text-[#45CDBB]">XXXX-XXXX-4821</td>
                        <td className="py-2.5 px-4 text-[#9AA9BC]">Today, 10:14 AM</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#F4F7FB]">Karan Mehta</td>
                        <td className="py-2.5 px-4 text-[#9AA9BC]">karan@acme.co</td>
                        <td className="py-2.5 px-4 font-mono text-[#45CDBB]">PQRSX****K</td>
                        <td className="py-2.5 px-4 font-mono text-[#45CDBB]">XXXX-XXXX-9012</td>
                        <td className="py-2.5 px-4 text-[#9AA9BC]">Yesterday</td>
                      </tr>
                      {responseDemoScope === 'all' && (
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-[#F4F7FB]">Neha Joshi</td>
                          <td className="py-2.5 px-4 text-[#9AA9BC]">neha@studio.dev</td>
                          <td className="py-2.5 px-4 font-mono text-[#9AA9BC]/60">—</td>
                          <td className="py-2.5 px-4 font-mono text-[#9AA9BC]/60">—</td>
                          <td className="py-2.5 px-4 text-[#9AA9BC]">2 days ago</td>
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
      <section id="features" className="scroll-mt-20 py-20 bg-[#101A2B] border-y border-[#29374A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">
              Core Architecture
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F7FB] tracking-tight">
              Built like a modern SaaS studio, not a generic template
            </h2>
          </div>

          <div className="rounded-2xl border border-[#29374A] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#29374A] overflow-hidden bg-[#151F30]">
            {featureMatrix.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`p-7 sm:p-8 space-y-3 ${
                    idx >= 2 ? 'md:border-t md:border-[#29374A]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#45CDBB]/15 text-[#45CDBB] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#9AA9BC]">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F4F7FB]">{item.title}</h3>
                  <p className="text-sm text-[#9AA9BC] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. WORKFLOW & 11-FIELD GALLERY */}
      <section id="how-it-works" className="scroll-mt-20 py-20 bg-[#0B1220]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">Workflow</p>
              <h2 className="font-display text-3xl font-bold text-[#F4F7FB] tracking-tight">
                How CloudForms Works
              </h2>
            </div>

            <div className="rounded-2xl border border-[#29374A] bg-[#151F30] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#29374A]">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#45CDBB]/15 text-[#45CDBB] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#9AA9BC]/70">{step.num}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#F4F7FB]">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-[#9AA9BC] leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div id="field-types" className="scroll-mt-20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">
                  11 Validated Field Types
                </p>
                <h2 className="font-display text-3xl font-bold text-[#F4F7FB] tracking-tight">
                  Form Builder Capabilities
                </h2>
              </div>

              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#151F30] p-1 border border-[#29374A]">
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
                        ? 'bg-[#45CDBB] text-[#0B1220]'
                        : 'text-[#9AA9BC] hover:text-[#F4F7FB]'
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
                        ? 'bg-[#1B293B] border-[#45CDBB]/40 text-[#F4F7FB]'
                        : 'bg-[#151F30] border-[#29374A] text-[#F4F7FB]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#0B1220] border border-[#29374A] text-[#45CDBB] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold truncate">{field.name}</p>
                        {field.protectedField && (
                          <span className="rounded bg-[#45CDBB]/15 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#45CDBB]">
                            AES-256
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] mt-0.5 leading-snug text-[#9AA9BC]">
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
      <section className="py-20 bg-[#101A2B] border-t border-[#29374A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div
            id="use-cases"
            className="scroll-mt-20 rounded-2xl border border-[#29374A] bg-[#151F30] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#29374A]"
          >
            {useCases.map((uc) => {
              const Icon = uc.icon;
              return (
                <div key={uc.title} className="p-5 space-y-2">
                  <Icon className="w-4 h-4 text-[#45CDBB]" />
                  <p className="text-xs font-bold text-[#F4F7FB]">{uc.title}</p>
                  <p className="text-[11px] text-[#9AA9BC] leading-relaxed">{uc.desc}</p>
                </div>
              );
            })}
          </div>

          <div id="pricing" className="scroll-mt-20 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">
                Transparent Pricing
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F7FB] tracking-tight">
                Start free, upgrade when you need unlimited scale
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="rounded-2xl border border-[#29374A] bg-[#151F30] p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-[#F4F7FB]">Free</h3>
                    <Badge variant="secondary">Starter</Badge>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-bold text-[#F4F7FB]">₹0</span>
                    <span className="text-xs text-[#9AA9BC]">/ forever</span>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-[#9AA9BC]">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />5 lifetime form creations
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />All 11 validated field types
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />AES-256-GCM KYC encryption &amp; .xlsx export
                    </li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full h-11 rounded-xl font-semibold">
                  <Link to={startPath}>Start Free</Link>
                </Button>
              </div>

              <div className="rounded-2xl border border-[#45CDBB]/60 bg-[#151F30] p-7 flex flex-col justify-between space-y-6 shadow-[0_12px_36px_rgba(69,205,187,0.12)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-[#F4F7FB]">Pro</h3>
                    <Badge variant="cyan">Unlimited</Badge>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-4xl font-bold text-[#F4F7FB]">₹299</span>
                    <span className="text-xs text-[#9AA9BC]">/ month</span>
                    <span className="text-xs text-[#9AA9BC]">or</span>
                    <span className="font-display text-2xl font-bold text-[#45CDBB]">₹2,999</span>
                    <span className="text-xs text-[#9AA9BC]">/ year</span>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-[#F4F7FB]/90">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />Unlimited form creations &amp; responses
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />Full custom branding &amp; theme presets
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#45CDBB] shrink-0" />Priority email support
                    </li>
                  </ul>
                  <p className="text-[11px] text-[#9AA9BC] bg-[#0B1220] border border-[#29374A] rounded-lg px-3 py-2 flex items-start gap-2">
                    <Info className="w-3.5 h-3.5 text-[#45CDBB] shrink-0 mt-0.5" />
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
      <section id="security" className="scroll-mt-20 py-20 bg-[#0B1220] border-t border-[#29374A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">
                Security Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F7FB]">
                Engineered for sensitive data from input to Excel export
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#29374A] bg-[#151F30] px-3.5 py-1.5 text-xs text-[#9AA9BC]">
              <ShieldCheck className="w-4 h-4 text-[#45CDBB]" />
              <span>Public Submission → Server Validation → Encrypted Storage</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-[#29374A] divide-y md:divide-y-0 md:divide-x divide-[#29374A] overflow-hidden bg-[#151F30]">
            {securityItems.map((sec, idx) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className={`p-6 space-y-2.5 ${idx >= 3 ? 'lg:border-t lg:border-[#29374A]' : ''}`}
                >
                  <Icon className="w-5 h-5 text-[#45CDBB]" />
                  <h3 className="font-display text-sm font-bold text-[#F4F7FB]">{sec.title}</h3>
                  <p className="text-xs text-[#9AA9BC] leading-relaxed">{sec.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION + ABOUT + FINAL CTA */}
      <section id="faq" className="scroll-mt-20 py-20 bg-[#101A2B] border-t border-[#29374A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-6">
            <div className="text-center space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#45CDBB]">FAQ</p>
              <h2 className="font-display text-3xl font-bold text-[#F4F7FB]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="rounded-2xl border border-[#29374A] bg-[#151F30] divide-y divide-[#29374A] overflow-hidden">
              {faqs.map((faq, idx) => {
                const isOpen = activeFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#1B293B]/60 transition-colors duration-micro cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#F4F7FB]">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#9AA9BC] shrink-0 transition-transform duration-micro ${
                          isOpen ? 'rotate-180 text-[#45CDBB]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-4 text-xs sm:text-sm text-[#9AA9BC] leading-relaxed">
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
            className="scroll-mt-20 rounded-2xl border border-[#29374A] bg-gradient-to-br from-[#151F30] to-[#0B1220] text-[#F4F7FB] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#45CDBB]">
                CloudRegex Infotech Pvt Ltd
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Your Next Form Starts Here.
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA9BC] leading-relaxed">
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
