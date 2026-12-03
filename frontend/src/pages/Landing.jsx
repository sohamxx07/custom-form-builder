import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Sliders,
  Share2,
  BarChart3,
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
  Eye,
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
  Search,
  Filter,
  Layers,
  Smartphone,
  Monitor,
  SquarePen,
  SlidersHorizontal,
  Download,
} from 'lucide-react';
import Footer from '../components/Footer';

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [activeFaq, setActiveFaq] = useState(0);
  const [fieldCategory, setFieldCategory] = useState('all');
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
      tone: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      title: '11 Validated Field Types',
      sub: 'Text, choice, file & KYC',
      icon: Sliders,
      tone: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]',
    },
    {
      title: 'AES-256-GCM Protection',
      sub: 'PAN & Aadhaar encrypted',
      icon: ShieldCheck,
      tone: 'bg-[#14213D]/10 text-[#14213D] border-[#14213D]/15',
    },
    {
      title: 'Excel Export',
      sub: 'Clean .xlsx workbooks',
      icon: FileSpreadsheet,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create Form',
      desc: 'Set your form title and respondent instructions inside your CloudForms workspace.',
      icon: SquarePen,
      chipClass: 'bg-[#635BDB] text-white shadow-sm',
      borderClass: 'border-t-[#635BDB]',
    },
    {
      num: '02',
      title: 'Configure Fields',
      desc: 'Add any of the 11 field types, set required rules, and drag-and-drop to reorder.',
      icon: Sliders,
      chipClass: 'bg-[#20B8C5] text-white shadow-sm',
      borderClass: 'border-t-[#20B8C5]',
    },
    {
      num: '03',
      title: 'Preview & Publish',
      desc: 'Inspect desktop, tablet, and mobile layouts with live theme settings, then publish.',
      icon: Rocket,
      chipClass: 'bg-emerald-600 text-white shadow-sm',
      borderClass: 'border-t-emerald-500',
    },
    {
      num: '04',
      title: 'Analyze & Export',
      desc: 'Review submitted answers, preview uploaded files, and export all or filtered rows to .xlsx.',
      icon: FileSpreadsheet,
      chipClass: 'bg-[#14213D] text-white shadow-sm',
      borderClass: 'border-t-[#14213D]',
    },
  ];

  const supportedFieldTypes = [
    {
      name: 'Single-line Text',
      desc: 'Names, titles & short inputs',
      icon: Type,
      category: 'basic',
      iconBox: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      name: 'Email Address',
      desc: 'Validated contact email format',
      icon: Mail,
      category: 'basic',
      iconBox: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]',
    },
    {
      name: 'Number',
      desc: 'Quantities, scores & numeric IDs',
      icon: Hash,
      category: 'basic',
      iconBox: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      name: 'Paragraph',
      desc: 'Multi-line detailed responses',
      icon: AlignLeft,
      category: 'basic',
      iconBox: 'bg-[#F5F6FA] text-[#14213D] border-[#E3E7F0]',
    },
    {
      name: 'Date Picker',
      desc: 'Calendar date selector',
      icon: CalendarDays,
      category: 'basic',
      iconBox: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]',
    },
    {
      name: 'Dropdown Select',
      desc: 'Single-choice dropdown menus',
      icon: ListFilter,
      category: 'choice',
      iconBox: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      name: 'Multiple Choice',
      desc: 'Accessible radio lists',
      icon: Radio,
      category: 'choice',
      iconBox: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]',
    },
    {
      name: 'Checkboxes',
      desc: 'Multi-select option lists',
      icon: CheckSquare,
      category: 'choice',
      iconBox: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      name: 'File & Image Upload',
      desc: 'Documents & photos with size caps',
      icon: FileUp,
      category: 'choice',
      iconBox: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      name: 'PAN Card',
      desc: 'Format validation & AES-256-GCM encryption',
      icon: CreditCard,
      category: 'kyc',
      encrypted: true,
      sampleMask: 'ABCDE****F',
    },
    {
      name: 'Aadhaar UID',
      desc: '12-digit validation & AES-256-GCM encryption',
      icon: Fingerprint,
      category: 'kyc',
      encrypted: true,
      sampleMask: 'XXXX XXXX 1234',
    },
  ];

  const visibleFieldTypes =
    fieldCategory === 'all'
      ? supportedFieldTypes
      : supportedFieldTypes.filter((f) => f.category === fieldCategory);

  const responseMockRows = [
    {
      id: '#104',
      name: 'Aarav Mehta',
      form: 'Vendor KYC & Onboarding',
      pan: 'ABCDE****F',
      aadhaar: 'XXXX XXXX 4821',
      status: 'Filtered Match',
      matched: true,
    },
    {
      id: '#103',
      name: 'Priya Nair',
      form: 'Vendor KYC & Onboarding',
      pan: 'FGHIJ****K',
      aadhaar: 'XXXX XXXX 9012',
      status: 'Filtered Match',
      matched: true,
    },
    {
      id: '#102',
      name: 'Rohan Kulkarni',
      form: 'Workshop Registration',
      pan: '—',
      aadhaar: '—',
      status: 'PDF Attached',
      matched: false,
    },
  ];

  const shownResponseRows =
    responseDemoScope === 'filtered'
      ? responseMockRows.filter((r) => r.matched)
      : responseMockRows;

  const useCases = [
    {
      name: 'Feedback Forms',
      desc: 'Structured product & event feedback with ratings and open text.',
      icon: MessageSquare,
      accent: 'border-t-[#635BDB]',
      iconBg: 'bg-[#EEEAFE] text-[#635BDB] border-[#DDD5FA]',
    },
    {
      name: 'Registrations',
      desc: 'Workshops, seminars & intake with instant shareable URLs.',
      icon: UserPlus,
      accent: 'border-t-[#20B8C5]',
      iconBg: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]',
    },
    {
      name: 'Surveys',
      desc: 'Multi-choice, dropdown & typed responses exported cleanly.',
      icon: ClipboardList,
      accent: 'border-t-emerald-500',
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      name: 'Client Intake',
      desc: 'Organized project onboarding briefs with file attachments.',
      icon: Briefcase,
      accent: 'border-t-[#14213D]',
      iconBg: 'bg-[#F5F6FA] text-[#14213D] border-[#E3E7F0]',
    },
    {
      name: 'Verified KYC',
      desc: 'Document uploads plus AES-256-GCM PAN & Aadhaar protection.',
      icon: ShieldCheck,
      accent: 'border-t-amber-500',
      iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  const securityItems = [
    {
      title: 'JWT authentication and role-based access control',
      detail: 'Authenticated endpoints verify signed tokens and user roles before serving workspace or admin routes.',
      icon: Lock,
    },
    {
      title: 'Creator-level form and response isolation',
      detail: 'Forms, fields, and submissions are scoped strictly to their owning creator account.',
      icon: UserCheck,
    },
    {
      title: 'Backend schema validation and API rate limiting',
      detail: 'Server-side checks validate required fields, formats, file types, and request rates.',
      icon: Server,
    },
    {
      title: 'Google reCAPTCHA v3 bot defense',
      detail: 'Public submission routes verify bot protection tokens before accepting entries.',
      icon: Bot,
    },
    {
      title: 'AES-256-GCM encryption and default PAN/Aadhaar masking',
      detail: 'Sensitive identifiers are encrypted at rest and masked by default in tables and exports.',
      icon: KeyRound,
    },
    {
      title: 'Formula-safe ExcelJS spreadsheet generation',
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

  return (
    <div className="flex flex-col min-h-screen bg-[#F5F6FA] text-[#172033] overflow-x-clip">
      {/* SECTION 2 — DARK CINEMATIC HERO */}
      <section
        className="relative overflow-hidden text-white pt-12 pb-20 lg:pt-20 lg:pb-28"
        style={{
          background: 'linear-gradient(142deg, #0E172B 0%, #14213D 52%, #1D2F59 100%)',
        }}
      >
        {/* Subtle Abstract Grid & Gradient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-0 w-[36rem] h-[36rem] rounded-full bg-[#635BDB]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-24 w-[30rem] h-[30rem] rounded-full bg-[#20B8C5]/20 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#20B8C5]/40 text-xs font-semibold text-[#9AF0F6] backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#20B8C5]" />
                <span>CloudForms Form Studio &amp; Analytics</span>
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[54px] font-extrabold tracking-tight leading-[1.08] text-white">
                Build Intelligent Forms.{' '}
                <span className="bg-gradient-to-r from-[#20B8C5] via-[#7DDCE5] to-[#A7A1FF] bg-clip-text text-transparent">
                  Collect Smarter.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Create custom forms with drag-and-drop fields, preview live themes across devices, share public links, and export clean responses to Excel.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
                <Link to={startPath} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto h-12 px-7 text-sm sm:text-base font-semibold shadow-brand-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
                  >
                    <span>Create Your First Form</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>

                <a href="#features" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto h-12 px-6 text-sm sm:text-base font-semibold bg-white/10 hover:bg-white/15 text-white border-white/25 hover:text-white transition-all"
                  >
                    Explore Features
                  </Button>
                </a>
              </div>

              {/* Supporting Highlights */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2.5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#20B8C5] shrink-0" />
                  5 free lifetime forms
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#20B8C5] shrink-0" />
                  No respondent login needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#A7A1FF] shrink-0" />
                  Encrypted PAN/Aadhaar and .xlsx export
                </span>
              </div>
            </div>

            {/* Right: Layered CloudForms Form Studio Preview */}
            <div className="lg:col-span-6 relative">
              {/* Floating Chip: Encrypted PAN */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#14213D]/95 border border-[#20B8C5]/50 text-white text-[11px] font-semibold shadow-lg backdrop-blur-md absolute -top-4 left-6 z-20 animate-cf-float">
                <Lock className="w-3.5 h-3.5 text-[#20B8C5]" />
                <span>Encrypted PAN</span>
              </div>

              {/* Floating Chip: Published */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold shadow-lg absolute -top-3 right-6 z-20 animate-cf-float-delayed">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                <span>Published</span>
              </div>

              {/* Floating Chip: Excel Ready */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#172033] border border-[#E3E7F0] text-[11px] font-bold shadow-lg absolute -bottom-4 left-8 z-20 animate-cf-float-delayed">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Excel Ready</span>
              </div>

              {/* Floating Chip: Live Preview */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#635BDB] text-white text-[11px] font-bold shadow-lg absolute -bottom-3 right-8 z-20 animate-cf-float">
                <Eye className="w-3.5 h-3.5 text-[#9AF0F6]" />
                <span>Live Preview</span>
              </div>

              {/* Main Studio Mockup Frame */}
              <div className="rounded-2xl bg-white/10 p-2 sm:p-3 border border-white/20 shadow-2xl backdrop-blur-md">
                <div className="rounded-xl bg-[#F5F6FA] overflow-hidden border border-[#E3E7F0] text-[#172033]">
                  {/* Studio Top Browser & Action Toolbar */}
                  <div className="bg-white border-b border-[#E3E7F0] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="ml-2 text-[10px] font-mono text-[#68738A] bg-[#F5F6FA] border border-[#E3E7F0] px-2 py-0.5 rounded truncate">
                        Form Studio · Customer KYC &amp; Intake
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-1 rounded-md bg-[#EEEAFE] text-[#4B42B8] text-[10px] font-semibold inline-flex items-center gap-1">
                        <Eye className="w-2.5 h-2.5" />
                        Preview
                      </span>
                      <span className="px-2 py-1 rounded-md bg-[#635BDB] text-white text-[10px] font-semibold inline-flex items-center gap-1">
                        <Rocket className="w-2.5 h-2.5" />
                        Publish
                      </span>
                    </div>
                  </div>

                  {/* Studio Inner 3-Zone Workspace */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[330px]">
                    {/* Mini Field Library */}
                    <div className="hidden sm:flex sm:col-span-4 bg-white border-r border-[#E3E7F0] p-3 flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#68738A]">
                            Field Library
                          </span>
                          <span className="text-[9px] font-semibold text-[#635BDB] bg-[#EEEAFE] px-1.5 py-0.5 rounded">
                            11 Types
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {[
                            { name: 'Single-line Text', Icon: Type, active: false },
                            { name: 'PAN Card', Icon: CreditCard, active: true },
                            { name: 'Aadhaar UID', Icon: Fingerprint, active: false },
                            { name: 'File Upload', Icon: FileUp, active: false },
                            { name: 'Dropdown Select', Icon: ListFilter, active: false },
                          ].map((f) => {
                            const FIcon = f.Icon;
                            return (
                              <div
                                key={f.name}
                                className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-2 ${
                                  f.active
                                    ? 'bg-[#EEEAFE] border-[#635BDB] text-[#4B42B8]'
                                    : 'bg-[#F5F6FA] border-[#E3E7F0] text-[#172033]'
                                }`}
                              >
                                <FIcon className="w-3 h-3 text-[#635BDB] shrink-0" />
                                <span className="truncate">{f.name}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#E3E7F0] flex items-center justify-between text-[10px]">
                        <span className="text-[#68738A] font-medium">Responses</span>
                        <span className="font-bold text-[#117A84] bg-[#E7F8FA] px-2 py-0.5 rounded-full">
                          Ready for .xlsx
                        </span>
                      </div>
                    </div>

                    {/* Central Form Canvas */}
                    <div
                      className="sm:col-span-8 p-3.5 space-y-2.5"
                      style={{
                        backgroundColor: '#F5F6FA',
                        backgroundImage: 'radial-gradient(#D5DCE9 1px, transparent 1px)',
                        backgroundSize: '14px 14px',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#172033]">
                          Form Canvas (3 Fields)
                        </span>
                        <span className="text-[9px] font-semibold text-[#117A84] bg-[#E7F8FA] border border-[#B9ECEF] px-2 py-0.5 rounded-full">
                          Drag &amp; Drop
                        </span>
                      </div>

                      {[
                        {
                          idx: '#1',
                          name: 'Full Legal Name',
                          sub: 'Single-line Text',
                          req: true,
                          selected: false,
                          Icon: Type,
                        },
                        {
                          idx: '#2',
                          name: 'PAN Card Number',
                          sub: 'AES-256-GCM Encrypted · Masked',
                          req: true,
                          selected: true,
                          Icon: CreditCard,
                        },
                        {
                          idx: '#3',
                          name: 'Identity Document',
                          sub: 'PDF / JPG / PNG · Max 5 MB',
                          req: false,
                          selected: false,
                          Icon: FileUp,
                        },
                      ].map((item) => {
                        const FIcon = item.Icon;
                        return (
                          <div
                            key={item.idx}
                            className={`rounded-xl border bg-white p-2.5 flex items-center justify-between gap-2 transition-all ${
                              item.selected
                                ? 'border-[#635BDB] ring-2 ring-[#635BDB]/15 shadow-xs'
                                : 'border-[#E3E7F0]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  item.selected
                                    ? 'bg-[#635BDB] text-white'
                                    : 'bg-[#EEEAFE] text-[#635BDB]'
                                }`}
                              >
                                <FIcon className="w-3.5 h-3.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-[11px] font-bold text-[#172033] truncate">
                                    {item.idx} {item.name}
                                  </p>
                                  {item.req && (
                                    <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-[#E7F8FA] text-[#117A84]">
                                      Required
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-[#68738A] truncate">{item.sub}</p>
                              </div>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-[#68738A] shrink-0" />
                          </div>
                        );
                      })}

                      {/* Mobile floating indicators summary */}
                      <div className="sm:hidden flex flex-wrap gap-1.5 pt-1">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Published
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EEEAFE] text-[#4B42B8]">
                          Encrypted PAN
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F8FA] text-[#117A84]">
                          Excel Ready
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — TRUST / QUICK HIGHLIGHTS STRIP */}
      <section className="bg-white border-b border-[#E3E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#E3E7F0]">
            {trustHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3.5 py-3 sm:py-2 lg:px-6 first:lg:pl-0 last:lg:pr-0 group transition-colors"
                >
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${item.tone}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#172033] leading-tight">{item.title}</p>
                    <p className="text-xs text-[#68738A] mt-0.5 truncate">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 — EDITORIAL PRODUCT SHOWCASE (ALTERNATING COMPOSITIONS) */}
      <section className="py-16 lg:py-24 bg-[#F5F6FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          <div className="max-w-2xl space-y-3">
            <Badge variant="default" className="text-xs px-3 py-1">
              Inside CloudForms
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172033]">
              A cohesive workspace from first field to final spreadsheet
            </h2>
            <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
              Every part of CloudForms is built to keep form design, visual theming, public sharing, and response export clear and dependable.
            </p>
          </div>

          {/* Showcase Row 1: Form Studio */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#635BDB]">
                <SlidersHorizontal className="w-4 h-4" />
                <span>01 · Form Studio</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
                Toolbox, Canvas, and Properties working side-by-side
              </h3>
              <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
                Pick from categorized input components on the left, organize your form sheet on the central canvas with drag-and-drop or arrow controls, and tune labels, icons, extensions, and validation rules in the right inspector.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {['Categorized Toolbox', 'Drag-and-Drop Reorder', 'Required Rules'].map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-semibold px-3 py-1 rounded-full bg-white border border-[#E3E7F0] text-[#172033]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E3E7F0] bg-white p-4 sm:p-5 shadow-card">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  {/* Toolbox */}
                  <div className="sm:col-span-3 rounded-xl bg-[#F5F6FA] border border-[#E3E7F0] p-3 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#68738A]">
                      Toolbox
                    </p>
                    {['Short Text', 'Email', 'Dropdown', 'File Upload', 'PAN Card'].map((t, i) => (
                      <div
                        key={t}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold ${
                          i === 4
                            ? 'bg-[#635BDB] text-white'
                            : 'bg-white border border-[#E3E7F0] text-[#172033]'
                        }`}
                      >
                        {t}
                      </div>
                    ))}
                  </div>

                  {/* Canvas */}
                  <div className="sm:col-span-5 rounded-xl border border-[#E3E7F0] bg-[#FAFBFD] p-3 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#68738A]">
                      Editing Canvas
                    </p>
                    <div className="rounded-lg bg-white border border-[#E3E7F0] p-2.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#172033]">
                        <span>Applicant Name</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#E7F8FA] text-[#117A84]">
                          Required
                        </span>
                      </div>
                      <div className="h-6 rounded bg-[#F5F6FA] border border-[#E3E7F0]" />
                    </div>
                    <div className="rounded-lg bg-white border-2 border-[#635BDB] p-2.5 space-y-1 shadow-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#172033]">
                        <span>PAN Identifier</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#635BDB] text-white">
                          Selected
                        </span>
                      </div>
                      <div className="h-6 rounded bg-[#F5F6FA] border border-[#E3E7F0] px-2 flex items-center text-[10px] font-mono text-[#68738A]">
                        ABCDE1234F
                      </div>
                    </div>
                  </div>

                  {/* Properties */}
                  <div className="sm:col-span-4 rounded-xl bg-[#F5F6FA] border border-[#E3E7F0] p-3 space-y-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#68738A]">
                      Properties
                    </p>
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-[#68738A]">Field Label</span>
                      <div className="h-7 rounded-md bg-white border border-[#E3E7F0] px-2 flex items-center text-[11px] font-semibold text-[#172033]">
                        PAN Identifier
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-white border border-[#E3E7F0] rounded-md px-2 py-1.5 text-[10px] font-semibold">
                      <span>Required Field</span>
                      <span className="h-3.5 w-6 rounded-full bg-[#635BDB] inline-flex items-center justify-end p-0.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                      </span>
                    </div>
                    <div className="h-7 rounded-lg bg-[#14213D] text-white text-[10px] font-bold flex items-center justify-center">
                      Update Field
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Showcase Row 2: Custom Themes (Lavender Showcase Container) */}
          <div className="rounded-3xl bg-[#EEEAFE] border border-[#DDD5FA] p-6 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Visual Theme Preview */}
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="rounded-2xl bg-white border border-[#DDD5FA] shadow-card overflow-hidden">
                  {/* Banner Example */}
                  <div
                    className="px-6 py-5 text-white flex items-center justify-between gap-4"
                    style={{ background: 'linear-gradient(120deg, #14213D 0%, #635BDB 100%)' }}
                  >
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-[#9AF0F6]">
                        Header Banner Preview
                      </span>
                      <p className="text-base font-bold mt-0.5">Client Onboarding Intake</p>
                    </div>
                    <Badge variant="cyan" className="text-[10px] shrink-0">
                      Theme Preset
                    </Badge>
                  </div>

                  {/* Theme Controls Strip */}
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="space-y-2">
                      <p className="font-bold text-[#172033]">Color Palette</p>
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-full bg-[#14213D] ring-2 ring-offset-1 ring-[#14213D]" />
                        <span className="h-6 w-6 rounded-full bg-[#635BDB]" />
                        <span className="h-6 w-6 rounded-full bg-[#20B8C5]" />
                        <span className="h-6 w-6 rounded-full bg-emerald-600" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="font-bold text-[#172033]">Typography</p>
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#F5F6FA] border border-[#E3E7F0] font-semibold text-[#172033]">
                        Inter · Clean Sans
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="font-bold text-[#172033]">Card Corners</p>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-1 rounded-sm bg-[#F5F6FA] border border-[#E3E7F0] text-[10px]">
                          Sharp
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-[#EEEAFE] border border-[#635BDB] text-[#4B42B8] font-bold text-[10px]">
                          Rounded
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Editorial Copy */}
              <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4B42B8]">
                  <Palette className="w-4 h-4" />
                  <span>02 · Custom Themes</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
                  Tailored branding with curated presets and live styling
                </h3>
                <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
                  Adjust brand colors, typography, card corner radius, and header banners while watching your form update in real time before publishing.
                </p>
              </div>
            </div>
          </div>

          {/* Showcase Row 3: Instant Public Links */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#117A84]">
                <Share2 className="w-4 h-4" />
                <span>03 · Instant Public Links</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
                Responsive public forms on desktop, tablet, and mobile
              </h3>
              <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
                Publish once to generate a shareable link. Respondents complete your form cleanly on any screen size without creating an account or signing in.
              </p>
              <div className="flex items-center gap-4 pt-1 text-xs font-semibold text-[#172033]">
                <span className="inline-flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-[#635BDB]" /> Desktop Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#20B8C5]" /> Mobile Friendly
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E3E7F0] bg-white p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#E7F8FA] border border-[#B9ECEF] text-xs">
                  <span className="font-mono text-[#117A84] truncate">
                    https://cloudforms.app/public/forms/client-intake
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-[#117A84] font-bold text-[10px] shrink-0">
                    No Login Needed
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                  <div className="sm:col-span-8 rounded-xl border border-[#E3E7F0] bg-[#F5F6FA] p-4 space-y-2.5">
                    <div className="h-2.5 w-28 rounded bg-[#14213D]" />
                    <div className="h-8 rounded-lg bg-white border border-[#E3E7F0] px-2.5 flex items-center text-[11px] text-[#68738A]">
                      Full Name *
                    </div>
                    <div className="h-8 rounded-lg bg-white border border-[#E3E7F0] px-2.5 flex items-center text-[11px] text-[#68738A]">
                      Work Email *
                    </div>
                    <div className="h-8 rounded-lg bg-[#635BDB] text-white text-[11px] font-bold flex items-center justify-center">
                      Submit Response
                    </div>
                  </div>
                  <div className="sm:col-span-4 rounded-2xl border-[3px] border-[#14213D] bg-white p-3 space-y-2">
                    <div className="h-1.5 w-8 rounded-full bg-[#E3E7F0] mx-auto" />
                    <div className="h-2 w-16 rounded bg-[#635BDB]" />
                    <div className="h-6 rounded bg-[#F5F6FA] border border-[#E3E7F0]" />
                    <div className="h-6 rounded bg-[#F5F6FA] border border-[#E3E7F0]" />
                    <div className="h-6 rounded bg-[#635BDB] text-white text-[9px] font-bold flex items-center justify-center">
                      Submit
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — KEY FEATURES (ASYMMETRIC BENTO COMPOSITION) */}
      <section id="features" className="scroll-mt-20 py-16 lg:py-22 bg-white border-y border-[#E3E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-12">
            <Badge variant="default" className="text-xs px-3 py-1">
              Key Features
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172033]">
              Thoughtfully crafted for clarity from setup to export
            </h2>
            <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
              Every workflow needed to design dynamic forms, publish custom-branded links, and export verified data cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Feature 1 (Wide) */}
            <div className="lg:col-span-7 rounded-2xl border border-[#E3E7F0] bg-[#F5F6FA] p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#635BDB]/50 hover:shadow-card transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-11 w-11 rounded-xl bg-[#EEEAFE] border border-[#DDD5FA] text-[#635BDB] flex items-center justify-center">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#172033]">
                    Dynamic Form Studio
                  </h3>
                  <p className="text-sm text-[#68738A] leading-relaxed max-w-lg">
                    Add, configure, validate, and reorder fields with real-time feedback and clear required-field controls.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-lg bg-white border border-[#E3E7F0] text-xs font-semibold text-[#172033]">
                  Drag &amp; Drop Order
                </span>
                <span className="px-3 py-1 rounded-lg bg-white border border-[#E3E7F0] text-xs font-semibold text-[#172033]">
                  Custom Icons &amp; Labels
                </span>
                <span className="px-3 py-1 rounded-lg bg-white border border-[#E3E7F0] text-xs font-semibold text-[#172033]">
                  File Rules &amp; Extensions
                </span>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="lg:col-span-5 rounded-2xl border border-[#DDD5FA] bg-[#EEEAFE]/55 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:shadow-card transition-all">
              <div className="space-y-2">
                <div className="h-11 w-11 rounded-xl bg-white border border-[#DDD5FA] text-[#4B42B8] flex items-center justify-center">
                  <Palette className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#172033]">
                  Custom Themes &amp; Branding
                </h3>
                <p className="text-sm text-[#68738A] leading-relaxed">
                  Curated presets, colors, typography, card corners, and banners tailored per form.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="h-4 w-4 rounded-full bg-[#14213D]" />
                <span className="h-4 w-4 rounded-full bg-[#635BDB]" />
                <span className="h-4 w-4 rounded-full bg-[#20B8C5]" />
                <span className="text-xs font-semibold text-[#4B42B8] ml-1">
                  Live Multi-Viewport Preview
                </span>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="lg:col-span-5 rounded-2xl border border-[#B9ECEF] bg-[#E7F8FA]/55 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:shadow-card transition-all">
              <div className="space-y-2">
                <div className="h-11 w-11 rounded-xl bg-white border border-[#B9ECEF] text-[#117A84] flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#172033]">
                  Instant Public Links
                </h3>
                <p className="text-sm text-[#68738A] leading-relaxed">
                  Shareable public forms without respondent login across desktop, tablet, and mobile.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-white border border-[#B9ECEF] text-xs font-mono text-[#117A84] truncate">
                /public/forms/your-slug
              </div>
            </div>

            {/* Feature 4 (Wide Dark-Accented) */}
            <div className="lg:col-span-7 rounded-2xl border border-[#14213D]/15 bg-[#14213D] text-white p-6 sm:p-7 flex flex-col justify-between gap-5 hover:shadow-brand transition-all">
              <div className="space-y-2">
                <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/15 text-[#20B8C5] flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white">
                  Excel Export &amp; Filtering
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                  Search answers, mask sensitive fields, and export formatted workbooks generated server-side with ExcelJS.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-semibold text-[#9AF0F6]">
                  Export All &amp; Filtered
                </span>
                <span className="px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-semibold text-emerald-300">
                  Formula Safe (.xlsx)
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 — HOW CLOUDFORMS WORKS (CONNECTED VISUAL TIMELINE) */}
      <section id="how-it-works" className="scroll-mt-20 py-16 lg:py-22 bg-[#F5F6FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-14">
            <Badge variant="cyan" className="text-xs px-3 py-1">
              How CloudForms Works
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172033]">
              Launch and collect responses in four structured steps
            </h2>
          </div>

          <div className="relative">
            {/* Desktop Horizontal Connecting Line */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-[#635BDB] via-[#20B8C5] to-[#14213D]/40"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
              {steps.map((step) => {
                const StepIcon = step.icon;
                return (
                  <div
                    key={step.num}
                    className={`relative rounded-2xl border border-[#E3E7F0] border-t-4 ${step.borderClass} bg-white p-6 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all space-y-3.5`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-9 px-3 rounded-xl items-center justify-center font-bold text-xs tabular-nums ${step.chipClass}`}
                      >
                        {step.num}
                      </span>
                      <div className="h-9 w-9 rounded-lg bg-[#F5F6FA] border border-[#E3E7F0] text-[#172033] flex items-center justify-center">
                        <StepIcon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-[#172033]">
                      {step.num} {step.title}
                    </h3>
                    <p className="text-sm text-[#68738A] leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7 — FIELD LIBRARY (INTERACTIVE GALLERY) */}
      <section
        id="field-types"
        className="scroll-mt-20 py-16 lg:py-22 bg-white border-y border-[#E3E7F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-2.5">
              <Badge variant="default" className="text-xs px-3 py-1">
                Form Builder Capabilities
              </Badge>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172033]">
                11 validated field types built in
              </h2>
              <p className="text-sm sm:text-base text-[#68738A]">
                Configure placeholders, required rules, file format caps, and encrypted PAN/Aadhaar inputs directly in the studio.
              </p>
            </div>

            {/* Interactive Category Filter */}
            <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#F5F6FA] border border-[#E3E7F0] p-1 rounded-xl self-start">
              {[
                { key: 'all', label: 'All (11)' },
                { key: 'basic', label: 'Basic Inputs' },
                { key: 'choice', label: 'Choice & Upload' },
                { key: 'kyc', label: 'Encrypted KYC' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFieldCategory(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    fieldCategory === tab.key
                      ? 'bg-[#635BDB] text-white shadow-xs'
                      : 'text-[#68738A] hover:text-[#172033] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleFieldTypes.map((ft) => {
              const Icon = ft.icon;
              if (ft.encrypted) {
                return (
                  <div
                    key={ft.name}
                    className="p-5 rounded-2xl border border-[#20B8C5]/40 bg-gradient-to-br from-[#14213D] to-[#1D2F59] text-white shadow-card hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="h-10 w-10 rounded-xl bg-white/10 border border-[#20B8C5]/40 text-[#20B8C5] flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#20B8C5]/20 text-[#9AF0F6] border border-[#20B8C5]/35">
                        <Lock className="w-2.5 h-2.5" />
                        AES-256-GCM
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{ft.name}</h3>
                      <p className="text-xs text-slate-300 mt-1 leading-snug">{ft.desc}</p>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/10 font-mono text-[11px] text-[#9AF0F6] flex items-center justify-between">
                      <span>Masked:</span>
                      <span className="font-bold">{ft.sampleMask}</span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={ft.name}
                  className="p-4 rounded-2xl border border-[#E3E7F0] bg-[#F5F6FA]/70 hover:bg-white hover:border-[#635BDB]/45 hover:shadow-card transition-all flex items-start gap-3"
                >
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${ft.iconBox}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#172033]">{ft.name}</h3>
                    <p className="text-xs text-[#68738A] mt-0.5 leading-snug">{ft.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8 — RESPONSE MANAGEMENT & EXCEL EXPORT */}
      <section id="responses-export" className="scroll-mt-20 py-16 lg:py-22 bg-[#EEEAFE]/55">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <Badge variant="cyan" className="text-xs px-3 py-1">
                Response Management &amp; Excel Export
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                Inspect submissions and export formatted Excel (.xlsx) workbooks
              </h2>
              <p className="text-sm sm:text-base text-[#68738A] leading-relaxed">
                Search submissions in real time, inspect masked KYC entries safely, and download either your full dataset or filtered rows to Excel.
              </p>

              <ul className="space-y-3 text-sm text-[#172033]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Export All &amp; Export Filtered:</strong> Download every submission or only rows matching your active search query.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Masked PAN &amp; Aadhaar Examples:</strong> Identifiers stay masked (<code className="text-xs font-mono bg-white px-1.5 py-0.5 rounded border border-[#DDD5FA]">ABCDE****F</code>, <code className="text-xs font-mono bg-white px-1.5 py-0.5 rounded border border-[#DDD5FA]">XXXX XXXX 4821</code>) by default.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Formula Injection Protection:</strong> Server-side ExcelJS sanitization neutralizes leading formula characters cleanly.
                  </span>
                </li>
              </ul>
            </div>

            {/* Large Interactive Response Workspace Mockup */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#DDD5FA] bg-white shadow-card overflow-hidden">
                {/* Workspace Toolbar */}
                <div className="bg-[#F5F6FA] border-b border-[#E3E7F0] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-[#EEEAFE] text-[#635BDB] flex items-center justify-center">
                      <BarChart3 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#172033]">Responses Workspace</p>
                      <p className="text-[10px] text-[#68738A]">
                        Showing {shownResponseRows.length} of {responseMockRows.length} entries
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg bg-white border border-[#E3E7F0] p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('all')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          responseDemoScope === 'all'
                            ? 'bg-[#635BDB] text-white'
                            : 'text-[#68738A] hover:text-[#172033]'
                        }`}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setResponseDemoScope('filtered')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors flex items-center gap-1 ${
                          responseDemoScope === 'filtered'
                            ? 'bg-[#635BDB] text-white'
                            : 'text-[#68738A] hover:text-[#172033]'
                        }`}
                      >
                        <Filter className="w-2.5 h-2.5" />
                        Filtered
                      </button>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                      <Download className="w-3 h-3" />
                      {responseDemoScope === 'filtered' ? 'Export Filtered (.xlsx)' : 'Export All (.xlsx)'}
                    </span>
                  </div>
                </div>

                {/* Search Strip */}
                <div className="px-4 py-2.5 border-b border-[#E3E7F0] bg-white flex items-center justify-between gap-2 text-xs text-[#68738A]">
                  <div className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-[#635BDB]" />
                    <span className="font-medium">
                      {responseDemoScope === 'filtered'
                        ? 'Filter active: "Vendor KYC"'
                        : 'Search submissions by answer or response ID...'}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E7F8FA] text-[#117A84]">
                    Excel .xlsx
                  </span>
                </div>

                {/* Response Rows Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5F6FA] text-[10px] font-bold uppercase tracking-wider text-[#68738A] border-b border-[#E3E7F0]">
                      <tr>
                        <th className="py-2.5 px-4">ID</th>
                        <th className="py-2.5 px-4">Respondent</th>
                        <th className="py-2.5 px-4">PAN (Masked)</th>
                        <th className="py-2.5 px-4">Aadhaar (Masked)</th>
                        <th className="py-2.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E7F0]/70">
                      {shownResponseRows.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F5F6FA]/75 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#172033]">{row.id}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#172033]">{row.name}</p>
                            <p className="text-[10px] text-[#68738A]">{row.form}</p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-[#117A84] font-semibold">
                            {row.pan}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-[#117A84] font-semibold">
                            {row.aadhaar}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Badge variant="cyan" className="text-[10px]">
                              {row.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="px-4 py-2.5 bg-[#F5F6FA] border-t border-[#E3E7F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#68738A]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Formula injection protection active on all exported cells
                  </span>
                  <span className="font-mono text-[10px] text-[#4B42B8] font-semibold">
                    ExcelJS Server Export
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9 — USE CASES */}
      <section id="use-cases" className="scroll-mt-20 py-16 lg:py-20 bg-white border-y border-[#E3E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto space-y-2 mb-12">
            <Badge variant="default" className="text-xs px-3 py-1">
              Use Cases
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
              Built for practical data collection
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {useCases.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.name}
                  className={`rounded-2xl border border-[#E3E7F0] border-t-[3px] ${uc.accent} bg-[#F5F6FA]/70 hover:bg-white hover:shadow-card p-5 space-y-3 transition-all`}
                >
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center ${uc.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#172033]">{uc.name}</h3>
                  <p className="text-xs text-[#68738A] leading-relaxed">{uc.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 10 — PRICING */}
      <section id="pricing" className="scroll-mt-20 py-16 lg:py-22 bg-[#F5F6FA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-12">
            <Badge variant="default" className="text-xs px-3 py-1">
              Pricing
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172033]">
              Transparent Free and Pro plans
            </h2>
            <p className="text-sm sm:text-base text-[#68738A]">
              Start free with 5 lifetime forms and upgrade whenever your workspace requires unlimited scale.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* FREE PLAN */}
            <Card className="flex flex-col justify-between bg-white border-[#E3E7F0] rounded-2xl shadow-card">
              <CardHeader className="p-7 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#172033]">Free</CardTitle>
                  <Badge variant="secondary" className="text-xs">
                    Starter
                  </Badge>
                </div>
                <CardDescription className="text-xs text-[#68738A] mt-1">
                  Ideal for testing CloudForms and publishing your first forms.
                </CardDescription>
                <div className="pt-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-[#172033] tabular-nums">₹0</span>
                    <span className="text-xs font-medium text-[#68738A]">/ 5 lifetime forms</span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-7 pt-2 space-y-4">
                <div className="h-px bg-[#E3E7F0]" />
                <ul className="space-y-3 text-sm text-[#172033]">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>5 lifetime form creations</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>All 11 field types</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Public form links</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Response management and Excel export</span>
                  </li>
                </ul>

                <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#E3E7F0] text-xs text-[#68738A] flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                  <span>
                    Free accounts include 5 lifetime creations total. Deleting a form does not restore used quota.
                  </span>
                </div>
              </CardContent>

              <CardFooter className="p-7 pt-0">
                <Link to={startPath} className="w-full">
                  <Button variant="outline" size="lg" className="w-full h-11 text-sm font-semibold">
                    Create Your First Form
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            {/* PRO PLAN */}
            <Card className="flex flex-col justify-between bg-white border-2 border-[#635BDB] rounded-2xl shadow-brand-lg overflow-hidden">
              <div className="bg-[#14213D] text-white text-[11px] font-bold uppercase tracking-wider text-center py-2.5 px-4 flex items-center justify-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#20B8C5]" />
                <span>CloudForms Pro</span>
              </div>

              <CardHeader className="p-7 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#172033]">Pro</CardTitle>
                  <Badge variant="success" className="text-xs">
                    Unlimited Forms
                  </Badge>
                </div>
                <CardDescription className="text-xs text-[#68738A] mt-1">
                  Built for creators and teams managing ongoing form workflows.
                </CardDescription>
                <div className="pt-4">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl font-extrabold text-[#172033] tabular-nums">₹299</span>
                    <span className="text-xs font-medium text-[#68738A]">/month</span>
                    <span className="text-xs font-bold text-[#635BDB] ml-1 bg-[#EEEAFE] px-2.5 py-0.5 rounded-full">
                      ₹2,999/year
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-7 pt-2 space-y-4">
                <div className="h-px bg-[#E3E7F0]" />
                <ul className="space-y-3 text-sm text-[#172033]">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                    <span>
                      <strong>Unlimited form creations</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                    <span>Unlimited responses</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                    <span>Custom branding and theme presets</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                    <span>Priority support</span>
                  </li>
                </ul>

                <div className="p-3 rounded-xl bg-[#EEEAFE] border border-[#DDD5FA] text-xs text-[#172033] flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                  <span>
                    One-Time Manual Razorpay payment is active now for immediate Pro activation. Recurring AutoPay mandates remain pending merchant activation.
                  </span>
                </div>
              </CardContent>

              <CardFooter className="p-7 pt-0">
                <Link to="/pricing" className="w-full">
                  <Button size="lg" className="w-full h-11 text-sm font-semibold">
                    <span>Explore Pro Pricing</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* SECTION 11 — DARK SECURITY SECTION */}
      <section
        id="security"
        className="scroll-mt-20 py-16 lg:py-22 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(155deg, #0E172B 0%, #14213D 60%, #1A2B50 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-[26rem] h-[26rem] rounded-full bg-[#20B8C5]/10 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#20B8C5]/35 text-xs font-semibold text-[#9AF0F6]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#20B8C5]" />
                <span>Security &amp; Data Protection</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Protection built across authentication, validation, and storage
              </h2>
            </div>

            {/* Compact 3-Stage Architecture Pipeline */}
            <div className="flex flex-wrap items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-[11px] font-semibold text-slate-200">
              <span className="text-[#9AF0F6]">reCAPTCHA v3 + Rate Limit</span>
              <span className="text-slate-500">→</span>
              <span>Schema Check + AES-256-GCM</span>
              <span className="text-slate-500">→</span>
              <span className="text-emerald-300">Masked View &amp; Safe .xlsx</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {securityItems.map((sec) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className="p-5 rounded-2xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.08] hover:border-[#20B8C5]/40 transition-all space-y-2.5"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#20B8C5]/15 border border-[#20B8C5]/30 text-[#20B8C5] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">{sec.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{sec.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 12 — FAQ (ACCESSIBLE ACCORDION) */}
      <section id="faq" className="scroll-mt-20 py-16 lg:py-20 bg-white border-b border-[#E3E7F0]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-10">
            <Badge variant="default" className="text-xs px-3 py-1">
              FAQ
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border transition-colors overflow-hidden ${
                    isOpen
                      ? 'border-[#635BDB]/50 bg-white shadow-card'
                      : 'border-[#E3E7F0] bg-[#F5F6FA] hover:border-[#635BDB]/35'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                    className="w-full p-5 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#635BDB]/40"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-7 w-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          isOpen
                            ? 'bg-[#635BDB] text-white'
                            : 'bg-white border border-[#E3E7F0] text-[#68738A]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <h3 className="text-sm sm:text-base font-semibold text-[#172033]">{faq.q}</h3>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#68738A] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#635BDB]' : ''
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-200 ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-5 pl-[3.75rem] text-xs sm:text-sm text-[#68738A] leading-relaxed border-t border-[#E3E7F0]/70 pt-3.5">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT & CONTACT */}
      <section id="about" className="scroll-mt-20 py-12 bg-[#F5F6FA]">
        <div id="contact" className="scroll-mt-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#E3E7F0] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-[#EEEAFE] border border-[#DDD5FA] p-2 flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="CloudRegex Infotech Pvt Ltd"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#635BDB]">
                  About CloudForms
                </p>
                <h3 className="text-lg font-bold text-[#172033]">
                  A product by CloudRegex Infotech Pvt Ltd
                </h3>
                <p className="text-xs sm:text-sm text-[#68738A]">
                  Baramati, Maharashtra, India
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a href="mailto:support@cloudforms.io">
                <Button variant="outline" size="default" className="h-10 px-4 text-xs sm:text-sm">
                  <Mail className="w-4 h-4 text-[#635BDB]" />
                  <span>support@cloudforms.io</span>
                </Button>
              </a>
              <a href="https://cloudregex.com/" target="_blank" rel="noopener noreferrer">
                <Button size="default" className="h-10 px-4 text-xs sm:text-sm">
                  <span>cloudregex.com</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 13 — FINAL CONVERSION CTA */}
      <section
        className="text-white py-16 lg:py-20 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #14213D 0%, #272E6A 55%, #635BDB 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#20B8C5]/20 blur-3xl"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#20B8C5]/40 text-xs font-semibold text-[#9AF0F6]">
            <Sparkles className="w-3.5 h-3.5 text-[#20B8C5]" />
            <span>Start Free Today</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Your Next Form Starts Here.
          </h2>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
            Set up your workspace, customize fields, and start collecting clean responses.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={startPath}>
              <Button
                size="lg"
                className="h-12 px-8 text-sm sm:text-base font-bold bg-[#20B8C5] hover:bg-[#1BA5B1] text-[#0E172B] shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-6 text-sm sm:text-base font-semibold bg-white/10 hover:bg-white/15 text-white border-white/25 hover:text-white"
              >
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 14 — FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
