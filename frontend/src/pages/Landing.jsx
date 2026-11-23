import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import {
  Layers,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Sliders,
  Share2,
  BarChart3,
  ShieldCheck,
  FileText,
  ChevronDown,
  Mail,
  Check,
} from 'lucide-react';
import Footer from '../components/Footer';

const Landing = () => {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const fieldTypes = [
    { name: 'Short Text', desc: 'Single-line answers for names, titles, and short notes', tag: 'Text' },
    { name: 'Email Address', desc: 'Contact email input with automatic formatting check', tag: 'Email' },
    { name: 'Phone & Number', desc: 'Numeric answers, telephone numbers, and quantities', tag: 'Number' },
    { name: 'Date Picker', desc: 'Calendar date selection for appointments and events', tag: 'Calendar' },
    { name: 'Long Paragraph', desc: 'Multi-line text area for feedback and detailed answers', tag: 'Paragraph' },
    { name: 'Choice Menu', desc: 'Clean dropdown list to select one option', tag: 'Menu' },
    { name: 'Single Choice', desc: 'Select one option from clear circular buttons', tag: 'Choice' },
    { name: 'Checkboxes', desc: 'Multi-select options list for multiple answers', tag: 'Checkboxes' },
    { name: 'File & Photo Upload', desc: 'Upload documents, receipts, or photos with live preview', tag: 'Upload' },
  ];

  const faqs = [
    {
      q: 'Do people filling out my form need to create an account or sign in?',
      a: 'No! When you publish a form, you receive a direct, shareable web link. Anyone with the link can open, fill out, and submit answers from any mobile phone, tablet, or computer without signing up.',
    },
    {
      q: 'What types of questions and answers can I include in my form?',
      a: 'You can collect short text answers, email addresses, phone numbers, calendar dates, detailed feedback paragraphs, single-choice selection lists, multiple-choice checkboxes, and file or photo uploads with instant previews.',
    },
    {
      q: 'Can I test my form before sharing it with my audience?',
      a: 'Yes! CloudForms includes an interactive Preview Mode where you can test-drive your form just like your respondents will experience it. You can even adjust questions and theme styling directly inside the preview.',
    },
    {
      q: 'How do I view the answers submitted by respondents?',
      a: 'All responses appear instantly in your private Responses Dashboard. You can search answers, organize submissions from newest to oldest, and click on any submission to view the complete details.',
    },
    {
      q: 'Can I customize the colors and appearance of my form?',
      a: 'Yes! You can choose from pre-made themes or customize background colors, primary accent colors, fonts, and banner headers to match your personal or company style.',
    },
    {
      q: 'Is there any fee or limit on how many forms I can create?',
      a: 'CloudForms is completely free for creators. You can create as many draft and published forms as you need without any subscription limits.',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 selection:bg-[#4F46E5]/15 selection:text-[#3730A3]">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#1E1B4B] via-[#312E81] to-[#3730A3] text-white pt-16 pb-24 lg:pt-20 lg:pb-32">
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-blue-500/20 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Next-Gen Custom Form Studio & Form Builder</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15]">
                Build smarter custom forms with{' '}
                <span className="bg-gradient-to-r from-indigo-200 via-white to-purple-200 bg-clip-text text-transparent">
                  interactive clarity
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-indigo-100/90 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
                Empower your team to design versatile forms in minutes. Configure 9+ interactive field types, publish with a unique link, and collect respondent answers in a real-time analytics dashboard.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-white text-[#3730A3] hover:bg-indigo-50 active:bg-indigo-100 font-bold shadow-lg shadow-black/20 text-base h-12 px-7"
                  >
                    Get Started Free
                    <ArrowRight className="w-4 h-4 ml-2 text-[#4F46E5]" />
                  </Button>
                </Link>

                <a href="#features" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto bg-white/10 hover:bg-white/20 active:bg-white/25 text-white border-white/25 backdrop-blur-md font-semibold text-base h-12 px-6"
                  >
                    Explore Features
                  </Button>
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-indigo-200">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Instant shareable web links</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>9+ Question types</span>
                </div>
              </div>
            </div>

            {/* Right Hero Visual Showcase Card (Interactive Mockup) */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none rounded-2xl bg-slate-900/90 border border-white/15 p-5 shadow-2xl backdrop-blur-xl space-y-4">
                {/* Mockup Topbar */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <div className="h-3 w-3 rounded-full bg-red-500/80" />
                    <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                    <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                    <span className="text-[11px] font-mono text-slate-400 ml-2">cloudforms.io/dashboard</span>
                  </div>
                  <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] py-0">
                    Live Analytics
                  </Badge>
                </div>

                {/* Hero Mock Metrics */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/50">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Submissions</span>
                    <span className="text-xl font-black text-white">1,248</span>
                    <span className="text-[10px] text-emerald-400 font-semibold block mt-0.5">↑ 24% this week</span>
                  </div>
                  <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/50">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Completion</span>
                    <span className="text-xl font-black text-white">96.4%</span>
                    <span className="text-[10px] text-indigo-400 font-semibold block mt-0.5">Fast & easy</span>
                  </div>
                  <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/50">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Avg Time</span>
                    <span className="text-xl font-black text-white">1m 12s</span>
                    <span className="text-[10px] text-purple-400 font-semibold block mt-0.5">Streamlined</span>
                  </div>
                </div>

                {/* Mock Visual Graph */}
                <div className="bg-slate-800/40 rounded-xl p-3.5 border border-slate-700/50 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-semibold">Recent Response Stream</span>
                    <span className="text-[10px] text-slate-400">Live 10s ago</span>
                  </div>
                  <div className="flex items-end gap-1.5 h-16 pt-2">
                    {[45, 65, 30, 80, 55, 90, 70, 85, 95, 60, 88, 100].map((h, i) => (
                      <div
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-t transition-all ${
                          i === 11
                            ? 'bg-gradient-to-t from-[#4F46E5] to-[#818CF8]'
                            : 'bg-indigo-600/40 hover:bg-indigo-500/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Mock Active Form Card */}
                <div className="bg-gradient-to-r from-indigo-950/80 to-slate-900 rounded-xl p-3 border border-indigo-500/30 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center font-bold">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Client Onboarding Form</p>
                      <p className="text-[10px] text-slate-400">link: cloudforms.com/forms/feedback</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/50 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Published
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STATS / SOCIAL PROOF STRIP */}
      <section className="bg-white border-y border-slate-200/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="space-y-1">
              <p className="text-3xl font-black text-slate-900">9+</p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Field Types Supported</p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-black text-[#4F46E5]">100%</p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mobile Responsive</p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-black text-slate-900">0 ms</p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Setup Delay</p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-black text-emerald-600">Enterprise</p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Input Validation</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE FEATURES SECTION */}
      <section id="features" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <Badge className="bg-[#EEF2FF] text-[#3730A3] border border-indigo-100 text-xs px-3 py-1 font-semibold">
            Platform Capabilities
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Everything you need to collect information seamlessly
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            From intuitive field customization to one-click publishing and deep response analysis, CloudForms provides the complete workflow in one cohesive interface.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <Card className="border-border hover:shadow-lg transition-all duration-200 group bg-white">
            <CardHeader className="space-y-3 pb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#3730A3] text-white flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                <Sliders className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">
                Form Studio & Builder
              </CardTitle>
              <CardDescription className="text-sm text-slate-600 leading-relaxed">
                Design custom forms with a streamlined two-column studio. Add, edit, reorder, and configure field labels, placeholders, and required rules.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Feature 2 */}
          <Card className="border-border hover:shadow-lg transition-all duration-200 group bg-white">
            <CardHeader className="space-y-3 pb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20 group-hover:scale-105 transition-transform">
                <Layers className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">
                9+ Field Types
              </CardTitle>
              <CardDescription className="text-sm text-slate-600 leading-relaxed">
                Support for short text, contact info, numbers, dates, long written answers, single choices, multiple-select options, and photo or document attachments with live preview.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Feature 3 */}
          <Card className="border-border hover:shadow-lg transition-all duration-200 group bg-white">
            <CardHeader className="space-y-3 pb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <Share2 className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">
                One-Click Publishing
              </CardTitle>
              <CardDescription className="text-sm text-slate-600 leading-relaxed">
                Publish your forms with clean, memorable web addresses. Copy and share your direct form link with anyone via email, chat, or social media in one click.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Feature 4 */}
          <Card className="border-border hover:shadow-lg transition-all duration-200 group bg-white">
            <CardHeader className="space-y-3 pb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <BarChart3 className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">
                Responses Dashboard
              </CardTitle>
              <CardDescription className="text-sm text-slate-600 leading-relaxed">
                Review submitted answers in a real-time data table. Search submissions, inspect individual responses, and track engagement trends.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* 9 Field Types Showcase Pills */}
        <div className="mt-14 p-6 sm:p-8 bg-white rounded-2xl border border-border shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-6">
            <h3 className="text-lg font-bold text-slate-900">
              Interactive Field Types for Every Use Case
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Every field type includes custom placeholder support, real-time respondent validation, and image preview
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {fieldTypes.map((item, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl border border-slate-100 bg-[#EEF2FF]/40 hover:bg-[#EEF2FF] transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-900 text-xs">{item.name}</span>
                  <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-mono">
                    {item.tag}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-20 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-4 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/60 px-3 py-1 rounded-full">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              From idea to live submissions in minutes
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              CloudForms removes the friction between conceptualizing a questionnaire and receiving clean data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Step 1 */}
            <div className="relative space-y-3 bg-slate-800/60 p-6 rounded-2xl border border-slate-700/60">
              <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center font-bold text-lg">
                1
              </div>
              <h3 className="text-lg font-bold text-white">Create Form</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Provide a descriptive title and instructions for your respondents. All forms start safely in draft mode.
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative space-y-3 bg-slate-800/60 p-6 rounded-2xl border border-slate-700/60">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-lg">
                2
              </div>
              <h3 className="text-lg font-bold text-white">Add Custom Fields</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Choose text answers, selection menus, checkboxes, or file attachments. Mark required questions and configure choices with ease.
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative space-y-3 bg-slate-800/60 p-6 rounded-2xl border border-slate-700/60">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
                3
              </div>
              <h3 className="text-lg font-bold text-white">Test & Publish</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Test inputs in our dedicated Interactive Preview Mode. Then click Publish to receive your instant shareable form link.
              </p>
            </div>

            {/* Step 4 */}
            <div className="relative space-y-3 bg-slate-800/60 p-6 rounded-2xl border border-slate-700/60">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
                4
              </div>
              <h3 className="text-lg font-bold text-white">Analyze Responses</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Watch answers stream into your real-time responses dashboard with full search and inspection tools.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BENEFITS SECTION */}
      <section id="benefits" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Badge className="bg-[#EEF2FF] text-[#3730A3] border border-indigo-100 text-xs px-3 py-1 font-semibold">
              Why Creators Choose CloudForms
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Designed for speed, built for complete reliability
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Whether you need a quick feedback survey, client onboarding questionnaire, or file submission portal, CloudForms guarantees a seamless respondent journey.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start space-x-3.5">
                <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Zero Technical Barrier</h4>
                  <p className="text-xs text-slate-500 mt-0.5">No coding or complicated database setup required. Build and launch right in the browser.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Automated Validation</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Required questions, valid emails, numbers, and file sizes are automatically verified before submission so you always get clean data.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Responsive Everywhere</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Forms render with mobile-first perfection on iOS, Android, tablets, laptops, and ultra-wide screens.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Strict Creator Isolation</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Strict privacy controls ensure that only you can access and manage your forms and submitted responses.</p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link to="/register">
                <Button size="lg" className="font-bold">
                  Create Your Free Account
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="bg-gradient-to-br from-[#EEF2FF] to-white p-8 sm:p-10 rounded-3xl border border-indigo-100 shadow-xl space-y-6">
            <div className="flex items-center space-x-3 text-indigo-700">
              <div className="h-10 w-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Production-Grade Security</h3>
                <p className="text-xs text-slate-500">Built for high availability and maximum data privacy</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                <span>Field Security Checks</span>
                <span className="text-emerald-600 font-semibold">Active & Enforced</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700">Spam & Abuse Protection</span>
                  <span className="text-slate-600 font-medium">Automatic Rate Limiting</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-700">Attachment Safety</span>
                  <span className="text-slate-600 font-medium">Verified File Uploads</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-700">Data Storage & Backup</span>
                  <span className="text-slate-600 font-medium">Encrypted & Secure</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-indigo-50/70 rounded-xl border border-indigo-100/80 text-xs text-indigo-900 leading-relaxed">
              <strong>Creator Tip:</strong> Use the live preview mode before publishing your form to ensure your respondent flow is clear and intuitive!
            </div>
          </div>
        </div>
      </section>

      {/* 6. ABOUT SECTION */}
      <section id="about" className="py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="space-y-4">
            <Badge className="bg-[#EEF2FF] text-[#3730A3] border border-indigo-100 text-xs px-3 py-1 font-semibold">
              About CloudForms
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Building the future of smart, customizable forms
            </h2>
            <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
              CloudForms was engineered to bridge the gap between clunky, slow forms and expensive proprietary survey tools. We believe creators should have complete freedom to define fields, customize input parameters, and review answers with maximum simplicity.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <div className="px-5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              100% Free for Creators
            </div>
            <div className="px-5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              Instant Shareable Web Links
            </div>
            <div className="px-5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              Real-Time Response Analytics
            </div>
          </div>

          {/* Company Attribution Card */}
          <div className="pt-4 max-w-2xl mx-auto">
            <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm text-left">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                <div className="p-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src="/logo.png"
                    alt="CloudRegex Infotech Pvt Ltd"
                    className="w-16 h-16 object-contain rounded-lg"
                  />
                </div>
                <div className="space-y-2 text-center sm:text-left flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Company Attribution
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      Baramati, Maharashtra, India
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    CloudRegex Infotech Pvt Ltd
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    CloudForms is developed and maintained by <strong>CloudRegex Infotech Pvt Ltd</strong>, providing next-generation digital platforms and engineering excellence.
                  </p>
                  <div className="pt-2">
                    <a
                      href="https://cloudregex.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800 transition group"
                    >
                      Visit cloudregex.com
                      <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION SECTION */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <Badge className="bg-[#EEF2FF] text-[#3730A3] border border-indigo-100 text-xs px-3 py-1 font-semibold">
            Common Inquiries
          </Badge>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600">
            Have questions about how CloudForms works? We have answers.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <Card
                key={idx}
                className="border-border overflow-hidden transition-all duration-150 cursor-pointer"
                onClick={() => toggleFaq(idx)}
              >
                <div className="p-5 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 pr-4">
                    {faq.q}
                  </h4>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#4F46E5]' : ''
                    }`}
                  />
                </div>
                {isOpen && (
                  <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 mt-1 pt-3 animate-in fade-in-50 duration-150">
                    {faq.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* 8. CONTACT SECTION */}
      <section id="contact" className="py-16 bg-[#EEF2FF]/60 border-t border-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge className="bg-white text-[#3730A3] border border-indigo-200 text-xs px-3 py-1 font-semibold">
            Get In Touch
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Ready to integrate or have feedback?
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Have questions, feedback, or need assistance? Our support team is here to help you get the most out of CloudForms.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a
              href="mailto:support@cloudforms.io"
              className="inline-flex items-center text-xs font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 px-4 py-2.5 rounded-lg shadow-sm transition"
            >
              <Mail className="w-4 h-4 mr-2 text-[#4F46E5]" />
              support@cloudforms.io
            </a>
          </div>
        </div>
      </section>

      {/* 9. FINAL CTA BANNER */}
      <section className="bg-gradient-to-r from-[#1E1B4B] via-[#3730A3] to-[#4F46E5] text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Start building your custom forms today
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto leading-relaxed">
            Free forever for form creators. Collect responses, organize questions, and view submissions with effortless ease.
          </p>
          <div className="pt-2">
            <Link to="/register">
              <Button
                size="lg"
                className="bg-white text-[#3730A3] hover:bg-indigo-50 font-bold h-12 px-8 shadow-lg shadow-black/25 text-base"
              >
                Create Your Form Now - It's Free
                <ArrowRight className="w-4 h-4 ml-2 text-[#4F46E5]" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
