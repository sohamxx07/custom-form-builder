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
} from 'lucide-react';
import Footer from '../components/Footer';

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const benefits = [
    {
      title: 'Easy Form Builder',
      desc: 'Add, configure, and drag-and-drop reorder fields inside a clean two-panel studio.',
      icon: Sliders,
      accent: 'from-[#5428D8] to-[#21145C]',
    },
    {
      title: 'Custom Themes',
      desc: 'Choose curated presets or tailor colors, fonts, card corners, and banners with live preview.',
      icon: Palette,
      accent: 'from-[#5428D8] to-[#3978E8]',
    },
    {
      title: 'Instant Shareable Links',
      desc: 'Publish any form with a unique public link respondents can complete without signing in.',
      icon: Share2,
      accent: 'from-[#16A36A] to-emerald-700',
    },
    {
      title: 'Response Management',
      desc: 'Search submitted answers, preview uploaded files, and inspect individual entries cleanly.',
      icon: BarChart3,
      accent: 'from-[#3978E8] to-[#5428D8]',
    },
  ];

  const steps = [
    {
      num: '1',
      title: 'Create',
      desc: 'Give your form a title and description.',
      color: 'bg-[#5428D8]',
    },
    {
      num: '2',
      title: 'Customize',
      desc: 'Add fields and configure your form.',
      color: 'bg-[#3978E8]',
    },
    {
      num: '3',
      title: 'Publish',
      desc: 'Share your unique form link.',
      color: 'bg-[#16A36A]',
    },
    {
      num: '4',
      title: 'Manage',
      desc: 'Review and organize submitted responses.',
      color: 'bg-gradient-to-br from-[#5428D8] to-[#3978E8]',
    },
  ];

  const supportedFieldTypes = [
    { name: 'Single-line Text', desc: 'Names, titles & short inputs', icon: Type },
    { name: 'Email Address', desc: 'Validated contact emails', icon: Mail },
    { name: 'Number', desc: 'Quantities, scores & IDs', icon: Hash },
    { name: 'Paragraph', desc: 'Multi-line detailed answers', icon: AlignLeft },
    { name: 'Date Picker', desc: 'Calendar date selection', icon: CalendarDays },
    { name: 'Dropdown Select', desc: 'Clean single-choice menus', icon: ListFilter },
    { name: 'Multiple Choice', desc: 'Radio option lists', icon: Radio },
    { name: 'Checkboxes', desc: 'Multi-select answer lists', icon: CheckSquare },
    { name: 'File & Image Upload', desc: 'Docs & photos with size limits', icon: FileUp },
    { name: 'PAN Card', desc: 'Format check & field encryption', icon: CreditCard, badge: 'Encrypted' },
    { name: 'Aadhaar UID', desc: '12-digit check & encryption', icon: Fingerprint, badge: 'Encrypted' },
  ];

  const useCases = [
    { name: 'Feedback Forms', desc: 'Collect customer & product insights', icon: MessageSquare },
    { name: 'Registration Forms', desc: 'Events, workshops & sign-ups', icon: UserPlus },
    { name: 'Surveys', desc: 'Structured research & polls', icon: ClipboardList },
    { name: 'Client Onboarding', desc: 'Intake briefs & project details', icon: Briefcase },
    { name: 'Document Collection', desc: 'Resumes, IDs & verified files', icon: FileUp },
  ];

  const securityItems = [
    { title: 'Protected account access', icon: Lock },
    { title: 'Creator-level data isolation', icon: UserCheck },
    { title: 'Backend validation and rate limiting', icon: Server },
    { title: 'Google reCAPTCHA v3 bot protection', icon: Bot },
    { title: 'Encrypted sensitive field data', icon: KeyRound },
    { title: 'Secure file upload validation', icon: FileCheck2 },
  ];

  const faqs = [
    {
      q: 'Do respondents need an account to fill out a form?',
      a: 'No. Once you publish a form, anyone with your public link can submit responses on desktop, tablet, or mobile without signing in.',
    },
    {
      q: 'What is included in the Free plan?',
      a: 'The Free plan includes 5 lifetime form creations, the core form builder, shareable public links, and response management. Deleting a form does not restore the lifetime quota.',
    },
    {
      q: 'How do I upgrade to CloudForms Pro?',
      a: 'CloudForms Pro is available at ₹299/month or ₹2,999/year for unlimited form creation, unlimited responses, premium themes, and priority support. Manual one-time Razorpay payments are active now; recurring AutoPay mandates remain pending merchant activation.',
    },
    {
      q: 'Can I customize how my published form looks?',
      a: 'Yes. Open Preview & Theme Settings on any form to apply curated presets or customize primary colors, canvas backgrounds, typography, card corners, and header images.',
    },
    {
      q: 'How is sensitive form data handled?',
      a: 'Account sessions use JWT authentication, public submissions are protected with Google reCAPTCHA v3 and rate limiting, and sensitive PAN and Aadhaar fields are encrypted at the field level before storage.',
    },
  ];

  const startPath = isAuthenticated ? '/dashboard' : '/register';

  return (
    <div className="flex flex-col min-h-screen bg-[#F1EEFF] selection:bg-[#5428D8]/15 selection:text-[#5428D8]">
      {/* 1. HERO SECTION */}
      <section
        className="relative overflow-hidden text-white pt-14 pb-20 lg:pt-20 lg:pb-28"
        style={{
          background:
            'linear-gradient(135deg, #21145C 0%, #361C94 45%, #5428D8 82%, #3978E8 100%)',
        }}
      >
        {/* Subtle Dot Matrix & Ambient Depth */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.35) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="absolute -top-24 right-0 w-[34rem] h-[34rem] rounded-full bg-[#3978E8]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-20 w-[28rem] h-[28rem] rounded-full bg-[#5428D8]/35 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/25 text-xs font-semibold text-white shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Simple Forms. Smarter Workflow.</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.09] text-white">
                Create forms. Collect responses. Stay organized.
              </h1>

              <p className="text-base sm:text-lg text-indigo-100/90 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Build custom forms, share them instantly, and manage every response in one place with CloudForms.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link to={startPath} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-white text-[#19164B] hover:bg-[#F1EEFF] font-bold shadow-xl shadow-black/25 text-base h-12 px-8 rounded-xl"
                  >
                    <span>Start for Free</span>
                    <ArrowRight className="w-4 h-4 text-[#5428D8]" />
                  </Button>
                </Link>

                <a href="#features" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border-white/30 backdrop-blur-md font-semibold text-base h-12 px-7 rounded-xl"
                  >
                    Explore Features
                  </Button>
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 text-xs text-indigo-100">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
                  5 free lifetime forms
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
                  No respondent sign-in
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-200" />
                  reCAPTCHA v3 &amp; encrypted fields
                </span>
              </div>
            </div>

            {/* Right Side: Accurate CloudForms Form Builder Product Showcase */}
            <div className="lg:col-span-6 relative">
              <div className="rounded-3xl bg-white/10 p-2 sm:p-3 backdrop-blur-md border border-white/25 shadow-2xl">
                <div className="rounded-2xl bg-[#F1EEFF] overflow-hidden border border-[#E3DCFF] shadow-inner">
                  {/* Browser / App Window Bar */}
                  <div className="bg-white border-b border-[#E3DCFF] px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#16A36A]" />
                      <span className="ml-2 text-[11px] font-mono text-[#5E5B85] bg-[#FAF9FF] border border-[#E3DCFF] px-2.5 py-0.5 rounded-md hidden sm:inline">
                        cloudforms / forms / builder
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#16A36A] border border-[#16A36A]/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A36A]" />
                      Published
                    </span>
                  </div>

                  {/* Studio Workspace Body */}
                  <div className="flex min-h-[340px]">
                    {/* Mini Dark Sidebar */}
                    <div className="hidden sm:flex w-40 bg-[#21145C] text-white p-3.5 flex-col justify-between shrink-0">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-lg bg-white p-0.5 flex items-center justify-center">
                            <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
                          </div>
                          <div>
                            <span className="text-xs font-extrabold tracking-tight block leading-none">
                              CloudForms
                            </span>
                            <span className="text-[9px] text-indigo-200/75">Studio</span>
                          </div>
                        </div>

                        <div className="space-y-1 text-[11px]">
                          <div className="px-2.5 py-1.5 rounded-lg text-indigo-200/80">Dashboard</div>
                          <div className="px-2.5 py-1.5 rounded-lg bg-[#5428D8] text-white font-semibold shadow-sm">
                            Form Builder
                          </div>
                          <div className="px-2.5 py-1.5 rounded-lg text-indigo-200/80">Preview &amp; Theme</div>
                          <div className="px-2.5 py-1.5 rounded-lg text-indigo-200/80">Responses</div>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 space-y-1">
                        <p className="text-[10px] font-bold text-white">Free &amp; Pro Plans</p>
                        <p className="text-[9px] text-indigo-200/80 leading-tight">
                          Shareable links ready
                        </p>
                      </div>
                    </div>

                    {/* Mini Studio Canvas */}
                    <div className="flex-1 p-3.5 space-y-3 bg-[#F1EEFF] min-w-0">
                      {/* Mini Hero Banner */}
                      <div
                        className="rounded-xl px-4 py-3 text-white flex items-center justify-between gap-2 shadow-sm"
                        style={{
                          background: 'linear-gradient(135deg, #5428D8 0%, #3978E8 100%)',
                        }}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">Client Onboarding Form</p>
                          <p className="text-[10px] text-indigo-100/85 truncate">
                            Configure fields and publish
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2.5 py-1 rounded-lg bg-white text-[#19164B] text-[10px] font-bold inline-flex items-center gap-1">
                            <Eye className="w-2.5 h-2.5 text-[#5428D8]" />
                            Preview
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#16A36A] text-white text-[10px] font-bold inline-flex items-center gap-1">
                            <Rocket className="w-2.5 h-2.5" />
                            Publish
                          </span>
                        </div>
                      </div>

                      {/* Mini 2-Panel Builder */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        {/* Left Add Field Panel */}
                        <div className="sm:col-span-5 bg-white rounded-xl border border-[#E3DCFF] p-3 space-y-2.5 shadow-sm">
                          <div className="flex items-center gap-1.5">
                            <span className="h-5 w-5 rounded-md bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center">
                              <Plus className="w-3 h-3" />
                            </span>
                            <span className="text-[11px] font-bold text-[#19164B]">Add New Field</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[9px] font-bold text-[#5E5B85]">Field Label *</span>
                            <div className="h-7 rounded-lg border border-[#DDD6FE] bg-[#FAF9FF] px-2 flex items-center justify-between text-[10px] text-[#19164B] font-medium">
                              <span>Full Name</span>
                              <span className="text-[8px] text-[#8E8AB0]">9/100</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="p-1.5 rounded-lg border border-[#5428D8] bg-[#F1EEFF] text-[9px] font-bold text-[#19164B] flex items-center gap-1">
                              <Type className="w-2.5 h-2.5 text-[#5428D8]" />
                              Text
                            </div>
                            <div className="p-1.5 rounded-lg border border-[#E3DCFF] bg-white text-[9px] font-semibold text-[#5E5B85] flex items-center gap-1">
                              <Mail className="w-2.5 h-2.5 text-[#5428D8]" />
                              Email
                            </div>
                            <div className="p-1.5 rounded-lg border border-[#E3DCFF] bg-white text-[9px] font-semibold text-[#5E5B85] flex items-center gap-1">
                              <ListFilter className="w-2.5 h-2.5 text-[#5428D8]" />
                              Select
                            </div>
                            <div className="p-1.5 rounded-lg border border-[#E3DCFF] bg-white text-[9px] font-semibold text-[#5E5B85] flex items-center gap-1">
                              <FileUp className="w-2.5 h-2.5 text-[#5428D8]" />
                              Upload
                            </div>
                          </div>
                          <div className="h-7 rounded-lg bg-[#5428D8] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                            + Add Field to Form
                          </div>
                        </div>

                        {/* Right Configured Fields Panel */}
                        <div className="sm:col-span-7 bg-white rounded-xl border border-[#E3DCFF] p-3 space-y-2 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#19164B]">
                              Configured Fields (3)
                            </span>
                            <span className="text-[9px] font-semibold text-[#5428D8] bg-[#F1EEFF] px-2 py-0.5 rounded-full">
                              Drag to reorder
                            </span>
                          </div>

                          <div className="rounded-lg border-l-2 border-l-[#5428D8] border border-[#E3DCFF] bg-white p-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="h-6 w-6 rounded-md bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center shrink-0">
                                <Type className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold text-[#19164B] truncate">
                                  #1 Full Name <span className="text-[#5428D8]">• Required</span>
                                </p>
                                <p className="text-[9px] text-[#5E5B85]">Single-line Text</p>
                              </div>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-[#8E8AB0] shrink-0" />
                          </div>

                          <div className="rounded-lg border border-[#E3DCFF] bg-[#FAF9FF] p-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="h-6 w-6 rounded-md bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center shrink-0">
                                <Mail className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold text-[#19164B] truncate">
                                  #2 Work Email <span className="text-[#5428D8]">• Required</span>
                                </p>
                                <p className="text-[9px] text-[#5E5B85]">Email Address</p>
                              </div>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-[#8E8AB0] shrink-0" />
                          </div>

                          <div className="rounded-lg border border-[#E3DCFF] bg-[#FAF9FF] p-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="h-6 w-6 rounded-md bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center shrink-0">
                                <FileUp className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold text-[#19164B] truncate">
                                  #3 Project Brief
                                </p>
                                <p className="text-[9px] text-[#5E5B85]">File Upload (PDF, PNG)</p>
                              </div>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-[#8E8AB0] shrink-0" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KEY FEATURES (4 CARDS) */}
      <section id="features" className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <Badge className="text-xs px-3.5 py-1 font-semibold">Key Features</Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#19164B]">
            Built for clarity from first field to final response
          </h2>
          <p className="text-sm sm:text-base text-[#5E5B85] leading-relaxed">
            Everything required to create custom forms, apply consistent themes, and review submissions cleanly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="border-[#E3DCFF] hover:shadow-brand hover:-translate-y-1 hover:border-[#5428D8]/45 transition-all duration-200 group bg-white"
              >
                <CardHeader className="space-y-3.5 p-6">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <CardTitle className="text-lg font-bold text-[#19164B]">
                    {item.title}
                  </CardTitle>
                  <CardDescription className="text-sm text-[#5E5B85] leading-relaxed">
                    {item.desc}
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. HOW IT WORKS (4 CLEAR STEPS) */}
      <section id="how-it-works" className="py-16 lg:py-24 bg-[#21145C] text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#5428D8]/25 rounded-full blur-3xl pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-indigo-200 bg-white/10 border border-white/15 px-3.5 py-1 rounded-full">
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Launch your form in four straightforward steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => (
              <div
                key={step.num}
                className="relative space-y-3.5 bg-white/5 hover:bg-white/10 transition-all p-6 rounded-2xl border border-white/15"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${step.color} text-white flex items-center justify-center font-extrabold text-base shadow-lg`}
                >
                  {step.num}
                </div>
                <h3 className="text-lg font-bold text-white">{step.title}</h3>
                <p className="text-sm text-indigo-100/85 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SUPPORTED FIELD TYPES SHOWCASE */}
      <section id="field-types" className="py-16 lg:py-24 bg-white border-b border-[#E3DCFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
            <Badge className="text-xs px-3.5 py-1 font-semibold">Supported Field Types</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#19164B]">
              Flexible inputs for every type of data
            </h2>
            <p className="text-sm sm:text-base text-[#5E5B85]">
              Configure placeholders, required rules, file size limits, and encrypted identity inputs directly in the builder.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {supportedFieldTypes.map((ft) => {
              const Icon = ft.icon;
              return (
                <div
                  key={ft.name}
                  className="p-4 rounded-2xl border border-[#E3DCFF] bg-[#FAF9FF] hover:bg-[#F1EEFF]/70 hover:border-[#5428D8]/40 transition-all flex items-start gap-3.5"
                >
                  <div className="h-10 w-10 rounded-xl bg-white border border-[#DDD6FE] text-[#5428D8] flex items-center justify-center shrink-0 shadow-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-[#19164B]">{ft.name}</h3>
                      {ft.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#16A36A] border border-[#16A36A]/20">
                          {ft.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5E5B85] mt-0.5 leading-snug">{ft.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. USE CASES */}
      <section id="use-cases" className="py-16 lg:py-20 bg-[#F1EEFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto space-y-2.5 mb-10">
            <Badge className="text-xs px-3.5 py-1 font-semibold">Use Cases</Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#19164B]">
              Ready for common workflows
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {useCases.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.name}
                  className="rounded-2xl border border-[#E3DCFF] bg-white hover:border-[#5428D8]/45 hover:shadow-brand hover:-translate-y-0.5 p-5 text-center space-y-2.5 transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-[#F1EEFF] border border-[#DDD6FE] text-[#5428D8] flex items-center justify-center mx-auto">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-bold text-[#19164B]">{uc.name}</p>
                  <p className="text-xs text-[#5E5B85] leading-snug">{uc.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. PRICING (FREE AND PRO PLANS ONLY) */}
      <section id="pricing" className="py-16 lg:py-24 bg-white border-y border-[#E3DCFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
            <Badge className="text-xs px-3.5 py-1 font-semibold">Pricing</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#19164B]">
              Simple plans for individuals and growing teams
            </h2>
            <p className="text-sm sm:text-base text-[#5E5B85]">
              Start on the Free plan and upgrade to Pro whenever you need unlimited forms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
            {/* FREE PLAN */}
            <Card className="flex flex-col justify-between bg-[#FAF9FF] border-[#E3DCFF] rounded-3xl shadow-card hover:shadow-brand transition-all">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#19164B]">Free</CardTitle>
                  <Badge variant="secondary" className="text-xs">
                    Starter
                  </Badge>
                </div>
                <CardDescription className="text-xs text-[#5E5B85] mt-1">
                  Ideal for testing CloudForms and publishing your first forms.
                </CardDescription>
                <div className="pt-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-black text-[#19164B]">₹0</span>
                    <span className="text-xs font-semibold text-[#5E5B85]">/ 5 lifetime forms</span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px bg-[#E3DCFF]" />
                <ul className="space-y-3 text-sm text-[#19164B]">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span>
                      <strong>5 lifetime form creations</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span>Core form builder</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span>Shareable public links</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span>Response management</span>
                  </li>
                </ul>

                <div className="p-3.5 rounded-xl bg-white border border-[#E3DCFF] text-xs text-[#5E5B85] flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                  <span>
                    Free accounts allow 5 lifetime form creations total. Deleting a form does not restore this quota.
                  </span>
                </div>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                <Link to={startPath} className="w-full">
                  <Button variant="outline" size="lg" className="w-full h-11 text-sm font-bold">
                    Start for Free
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            {/* PRO PLAN */}
            <Card className="flex flex-col justify-between bg-white border-2 border-[#5428D8] rounded-3xl shadow-brand overflow-hidden">
              <div
                className="text-white text-[11px] font-extrabold uppercase tracking-wider text-center py-2 px-4"
                style={{
                  background: 'linear-gradient(90deg, #5428D8 0%, #3978E8 100%)',
                }}
              >
                CloudForms Pro
              </div>

              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#19164B]">Pro</CardTitle>
                  <Badge variant="success" className="text-xs">
                    Unlimited Forms
                  </Badge>
                </div>
                <CardDescription className="text-xs text-[#5E5B85] mt-1">
                  Built for creators and teams with ongoing form needs.
                </CardDescription>
                <div className="pt-5">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl font-black text-[#19164B]">₹299</span>
                    <span className="text-xs font-semibold text-[#5E5B85]">/ month</span>
                    <span className="text-xs font-bold text-[#5428D8] ml-1">
                      or ₹2,999 / year
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px bg-[#F1EEFF]" />
                <ul className="space-y-3 text-sm text-[#19164B]">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                    <span>
                      <strong>Unlimited form creation</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                    <span>Unlimited responses</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                    <span>Premium themes and custom branding</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                    <span>Priority support</span>
                  </li>
                </ul>

                <div className="p-3.5 rounded-xl bg-[#F1EEFF] border border-[#DDD6FE] text-xs text-[#19164B] flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                  <span>
                    Manual one-time Razorpay checkout is active now for immediate Pro activation. Recurring AutoPay subscriptions remain pending merchant activation.
                  </span>
                </div>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                <Link to="/pricing" className="w-full">
                  <Button size="lg" className="w-full h-11 text-sm font-bold shadow-md shadow-[#5428D8]/25">
                    <span>Explore Pro Pricing</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* 7. TRUST & SECURITY */}
      <section id="security" className="py-16 bg-[#F1EEFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10">
            <Badge variant="success" className="text-xs px-3.5 py-1 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 inline" />
              Trust &amp; Security
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#19164B]">
              Verified safeguards across every layer
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {securityItems.map((sec) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className="flex items-center gap-3.5 p-4 rounded-2xl border border-[#E3DCFF] bg-white shadow-sm"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE] flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-[#19164B]">{sec.title}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FAQ SECTION */}
      <section id="faq" className="py-16 lg:py-20 bg-white border-t border-[#E3DCFF]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2.5 mb-10">
            <Badge className="text-xs px-3.5 py-1 font-semibold">FAQ</Badge>
            <h2 className="text-3xl font-extrabold text-[#19164B] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <Card
                  key={idx}
                  className="border-[#E3DCFF] bg-[#FAF9FF] overflow-hidden transition-all duration-150 cursor-pointer hover:border-[#5428D8]/45"
                  onClick={() => toggleFaq(idx)}
                >
                  <div className="p-5 flex items-center justify-between gap-4">
                    <h4 className="text-sm sm:text-base font-bold text-[#19164B]">{faq.q}</h4>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5E5B85] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#5428D8]' : ''
                      }`}
                    />
                  </div>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-[#5E5B85] leading-relaxed border-t border-[#E3DCFF] bg-white pt-3.5">
                      {faq.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. ABOUT & CONTACT */}
      <section id="about" className="py-12 bg-[#FAF9FF] border-t border-[#E3DCFF]">
        <div id="contact" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#E3DCFF] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-[#F1EEFF] border border-[#DDD6FE] p-2 flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="CloudRegex Infotech Pvt Ltd"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5428D8]">
                  About CloudForms
                </p>
                <h3 className="text-lg font-extrabold text-[#19164B]">
                  A product by CloudRegex Infotech Pvt Ltd
                </h3>
                <p className="text-xs sm:text-sm text-[#5E5B85]">
                  Baramati, Maharashtra, India
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a href="mailto:support@cloudforms.io">
                <Button variant="outline" size="default" className="h-10 px-4 text-xs sm:text-sm">
                  <Mail className="w-4 h-4 text-[#5428D8]" />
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

      {/* 10. FINAL CTA */}
      <section
        className="text-white py-16"
        style={{
          background: 'linear-gradient(135deg, #21145C 0%, #5428D8 60%, #3978E8 100%)',
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Create your first form today
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto leading-relaxed">
            Set up your workspace in seconds, configure custom fields, and start collecting responses cleanly.
          </p>
          <div className="pt-2">
            <Link to={startPath}>
              <Button
                size="lg"
                className="bg-white text-[#19164B] hover:bg-[#F1EEFF] font-bold h-12 px-8 shadow-xl shadow-black/25 text-base"
              >
                <span>Start for Free</span>
                <ArrowRight className="w-4 h-4 text-[#5428D8]" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
