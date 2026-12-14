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
  Info,
  Rocket,
  FileSpreadsheet,
  Layers,
  SquarePen,
  Download,
  Copy,
  Eye,
  Search,
  CheckCheck,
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
  { id: 'name', label: 'Full Name', type: 'text', typeLabel: 'Short Text', required: true, sample: 'Aarav Deshmukh', encrypted: false },
  { id: 'pan', label: 'PAN Card Number', type: 'pan', typeLabel: 'PAN Card (KYC)', required: true, sample: 'ABCDE1234F', encrypted: true },
];

const HERO_ADDABLE_FIELDS = [
  { id: 'email', label: 'Work Email', type: 'email', typeLabel: 'Email', required: true, sample: 'aarav@cloudregex.in', encrypted: false },
  { id: 'aadhaar', label: 'Aadhaar Number', type: 'aadhaar', typeLabel: 'Aadhaar (KYC)', required: true, sample: '4821 9034 1120', encrypted: true },
  { id: 'resume', label: 'Document Upload', type: 'file', typeLabel: 'File Upload (PDF/PNG)', required: false, sample: 'kyc-document.pdf · 1.2 MB', encrypted: false },
  { id: 'date', label: 'Onboarding Date', type: 'date', typeLabel: 'Date Picker', required: false, sample: '18 Dec 2026', encrypted: false },
];

const HERO_ACCENTS = [
  { name: 'Indigo', hex: '#4F46E5', soft: '#EEF2FF' },
  { name: 'Sky', hex: '#0284C7', soft: '#F0F9FF' },
  { name: 'Slate', hex: '#0F172A', soft: '#F1F5F9' },
  { name: 'Emerald', hex: '#10B981', soft: '#ECFDF5' },
];

const SHOWCASE_SCENES = [
  {
    id: 'builder',
    badge: '01 · Form Builder',
    title: 'Three-pane studio built for precision',
    desc: 'Compose forms with 11 validated field types, configure required rules, placeholders, and file limits in a distraction-free workspace.',
    icon: SquarePen,
  },
  {
    id: 'customize',
    badge: '02 · Customization',
    title: 'Brand presets & live device framing',
    desc: 'Switch accent colors, typography, and card styling with instant live feedback before publishing.',
    icon: Palette,
  },
  {
    id: 'publish',
    badge: '03 · Publishing',
    title: 'One-click public link distribution',
    desc: 'Publish any draft to generate a clean, persistent public URL that respondents can submit without signing in.',
    icon: Share2,
  },
  {
    id: 'responses',
    badge: '04 · Response Management',
    title: 'Structured submissions & masked KYC',
    desc: 'Search and filter incoming responses, inspect attachments, and keep PAN and Aadhaar numbers masked by default.',
    icon: Layers,
  },
  {
    id: 'export',
    badge: '05 · Excel Export',
    title: 'Formula-safe .xlsx workbooks',
    desc: 'Export all or filtered responses to clean ExcelJS spreadsheets with automatic formula-injection neutralization.',
    icon: FileSpreadsheet,
  },
];

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [activeFaq, setActiveFaq] = useState(0);
  const [fieldCategory, setFieldCategory] = useState('text');
  const [selectedFieldId, setSelectedFieldId] = useState('short-text');
  const [themeDemo, setThemeDemo] = useState('indigo');
  const [demoCopied, setDemoCopied] = useState(false);

  // Stage 8E Interactive Responses & Excel Preview State (Illustrative sample data only)
  const [responseSearch, setResponseSearch] = useState('');
  const [responseFormFilter, setResponseFormFilter] = useState('all');
  const [selectedSampleId, setSelectedSampleId] = useState('aarav');
  const [excelExportScope, setExcelExportScope] = useState('all');

  // Hero Interactive Studio State
  const [heroFields, setHeroFields] = useState(HERO_PRESET_FIELDS);
  const [selectedHeroId, setSelectedHeroId] = useState('pan');
  const [heroAccent, setHeroAccent] = useState(HERO_ACCENTS[0]);
  const [heroViewMode, setHeroViewMode] = useState('studio'); // 'studio' | 'preview'

  // 5-Scene Product Showcase State
  const [activeScene, setActiveScene] = useState('builder');
  const [sceneCopied, setSceneCopied] = useState(false);
  const [sceneResponseFilter, setSceneResponseFilter] = useState('all');
  const [sceneExportScope, setSceneExportScope] = useState('all');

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

  const workflowSteps = [
    {
      num: '01',
      phase: 'BUILD',
      tag: 'CREATE',
      headline: 'Bring your questions to life.',
      desc: 'Create powerful forms using 11 validated field types and configure the experience in the three-pane Studio.',
      icon: SquarePen,
      visual: (
        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] overflow-hidden shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#1E293B] border-b border-[#334155]">
            <span className="text-[11px] font-mono font-semibold text-[#CBD5E1]">studio / fields</span>
            <span className="text-[11px] font-mono font-semibold text-[#818CF8]">11 field types</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-[#334155]">
            <div className="sm:col-span-5 p-3.5 bg-[#0F172A] space-y-2">
              {['Short Text', 'Email', 'Dropdown', 'PAN Card'].map((f, i) => (
                <div
                  key={f}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium flex items-center justify-between ${
                    i === 3
                      ? 'border-[#818CF8] bg-[#4F46E5]/25 text-white'
                      : 'border-[#334155] bg-[#1E293B] text-[#CBD5E1]'
                  }`}
                >
                  <span>{f}</span>
                  <Plus className="w-3.5 h-3.5 text-[#818CF8]" />
                </div>
              ))}
            </div>
            <div className="sm:col-span-7 p-4 bg-[#0F172A] space-y-2.5">
              <div className="rounded-xl border border-[#334155] bg-[#1E293B] px-3.5 py-2.5">
                <span className="text-xs font-semibold text-white block">Full Name *</span>
                <span className="text-[11px] font-mono text-[#CBD5E1]">Short Text · Required</span>
              </div>
              <div className="rounded-xl border border-[#818CF8]/75 bg-[#1E293B] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">PAN Number *</span>
                  <span className="text-[10px] font-mono font-semibold text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/30 px-1.5 py-0.5 rounded">
                    AES-256
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#818CF8] mt-0.5 block">Regex validated</span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '02',
      phase: 'CUSTOMIZE',
      tag: 'DESIGN',
      headline: 'Make every form feel yours.',
      desc: 'Personalize colors, typography and layouts, then preview your form across desktop, tablet and mobile.',
      icon: Palette,
      visual: (
        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] overflow-hidden shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#1E293B] border-b border-[#334155]">
            <div className="flex items-center gap-2">
              {['#4F46E5', '#0284C7', '#0F172A', '#10B981'].map((hex, i) => (
                <span
                  key={hex}
                  className={`w-3.5 h-3.5 rounded-full border border-white/25 ${
                    i === 0 ? 'ring-2 ring-offset-1 ring-offset-[#1E293B] ring-[#818CF8]' : 'opacity-80'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <span className="text-[11px] font-mono text-[#CBD5E1] ml-1">Outfit · Electric Indigo</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-[#4F46E5] text-white font-semibold">Desktop</span>
              <span className="px-2 py-0.5 rounded bg-[#0F172A] border border-[#334155] text-[#CBD5E1]">Mobile</span>
            </div>
          </div>
          <div className="p-4 sm:p-5 bg-[#0F172A]">
            <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
              <div className="h-1.5 bg-[#818CF8]" />
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-white">Workshop Registration</span>
                  <span className="text-[10px] font-mono font-semibold text-[#818CF8] bg-[#4F46E5]/20 border border-[#818CF8]/40 px-2.5 py-0.5 rounded-full">
                    Custom Theme
                  </span>
                </div>
                <div className="h-9 rounded-lg border border-[#334155] bg-[#0F172A] px-3 flex items-center text-xs text-[#CBD5E1]">
                  Participant Email
                </div>
                <div className="h-9 rounded-lg bg-[#4F46E5] flex items-center justify-center text-xs font-semibold text-white">
                  Submit Registration
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '03',
      phase: 'PUBLISH',
      tag: 'SHARE',
      headline: 'Ready to share. Ready to collect.',
      desc: 'Publish your form and generate a public link that respondents can access without creating an account.',
      icon: Share2,
      visual: (
        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] p-5 space-y-4 shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#334155]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34D399]/15 border border-[#34D399]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D399]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              Published
            </span>
            <span className="text-[11px] font-mono text-[#CBD5E1]">No respondent login</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 h-10 rounded-lg border border-[#334155] bg-[#1E293B] px-3 flex items-center font-mono text-xs text-white truncate">
              /public/forms/client-onboarding
            </div>
            <span className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-[#334155] bg-[#1E293B] text-xs font-semibold text-white shrink-0">
              <Copy className="w-3.5 h-3.5 text-[#818CF8]" />
              Copy
            </span>
          </div>
          <p className="text-xs text-[#CBD5E1]">
            Protected by Google reCAPTCHA v3 and server-side rate limiting.
          </p>
        </div>
      ),
    },
    {
      num: '04',
      phase: 'COLLECT',
      tag: 'MANAGE',
      headline: 'Every response, handled securely.',
      desc: 'Validate submissions on the server, protect sensitive PAN and Aadhaar data with AES-256-GCM encryption, and manage responses in one place.',
      icon: Lock,
      visual: (
        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] overflow-hidden shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#1E293B] border-b border-[#334155]">
            <span className="text-[11px] font-mono font-semibold text-white">Responses · Masked KYC</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#34D399] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              AES-256-GCM
            </span>
          </div>
          <div className="divide-y divide-[#334155] text-xs bg-[#0F172A]">
            <div className="px-4 py-3 flex items-center justify-between gap-2 bg-[#1E293B]/60">
              <span className="font-semibold text-white truncate">Riya Kulkarni</span>
              <span className="font-mono text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/30 px-2.5 py-0.5 rounded shrink-0">
                ABCDE****F
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2 bg-[#1E293B]/60">
              <span className="font-semibold text-white truncate">Karan Mehta</span>
              <span className="font-mono text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/30 px-2.5 py-0.5 rounded shrink-0">
                XXXX-XXXX-9012
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '05',
      phase: 'EXPORT',
      tag: 'ANALYZE',
      headline: 'Turn responses into usable data.',
      desc: 'Download formula-safe Excel workbooks containing all responses or only your filtered results.',
      icon: FileSpreadsheet,
      visual: (
        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] overflow-hidden shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#1E293B] border-b border-[#334155]">
            <span className="text-[11px] font-mono font-semibold text-white">responses-export.xlsx</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#818CF8] bg-[#4F46E5]/25 border border-[#818CF8]/40 px-2.5 py-0.5 rounded">
              <Download className="w-3 h-3" />
              All / Filtered
            </span>
          </div>
          <div className="overflow-x-auto bg-[#0F172A]">
            <table className="w-full text-left text-[11px] font-mono border-collapse">
              <thead className="bg-[#1E293B] border-b border-[#334155] text-[#CBD5E1]">
                <tr className="divide-x divide-[#334155]">
                  <th className="py-2 px-3.5 font-semibold">Respondent</th>
                  <th className="py-2 px-3.5 font-semibold">PAN (Masked)</th>
                  <th className="py-2 px-3.5 font-semibold">Formula Guard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155] text-white">
                <tr className="divide-x divide-[#334155]">
                  <td className="py-2.5 px-3.5 font-medium">Riya Kulkarni</td>
                  <td className="py-2.5 px-3.5 text-[#34D399]">ABCDE****F</td>
                  <td className="py-2.5 px-3.5 text-[#CBD5E1]">Clean cell</td>
                </tr>
                <tr className="divide-x divide-[#334155]">
                  <td className="py-2.5 px-3.5 font-medium">Sample Row</td>
                  <td className="py-2.5 px-3.5 text-[#CBD5E1]">—</td>
                  <td className="py-2.5 px-3.5 text-[#818CF8]">&apos;=SUM() neutralized</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
  ];

  const fieldCategories = [
    { id: 'text', label: 'Text & Contact' },
    { id: 'choice', label: 'Choices & Dates' },
    { id: 'verified', label: 'File & KYC' },
  ];

  const fieldCapabilities = [
    {
      id: 'short-text',
      name: 'Short Text',
      desc: 'Single-line names, titles, and codes.',
      category: 'text',
      icon: Type,
      sampleLabel: 'Full Name',
      helper: 'Single-line text input',
      badge: 'Standard',
    },
    {
      id: 'email',
      name: 'Email',
      desc: 'Format-validated contact addresses.',
      category: 'text',
      icon: Mail,
      sampleLabel: 'Work Email Address',
      helper: 'Validates standard email format (name@domain.com)',
      badge: 'Email Format',
    },
    {
      id: 'number',
      name: 'Number',
      desc: 'Numeric entries, quantities, and scores.',
      category: 'text',
      icon: Hash,
      sampleLabel: 'Team Size',
      helper: 'Accepts numeric values only',
      badge: 'Numeric',
    },
    {
      id: 'textarea',
      name: 'Textarea',
      desc: 'Multi-line notes and detailed feedback.',
      category: 'text',
      icon: AlignLeft,
      sampleLabel: 'Project Requirements',
      helper: 'Multi-line text area for detailed responses',
      badge: 'Long Text',
    },
    {
      id: 'date',
      name: 'Date',
      desc: 'Calendar picker for schedules and DOB.',
      category: 'choice',
      icon: CalendarDays,
      sampleLabel: 'Preferred Onboarding Date',
      helper: 'Native date picker (YYYY-MM-DD)',
      badge: 'Calendar',
    },
    {
      id: 'dropdown',
      name: 'Dropdown',
      desc: 'Compact single-select option menus.',
      category: 'choice',
      icon: ListFilter,
      sampleLabel: 'Department',
      helper: 'Single selection from configured options',
      badge: 'Select',
      options: ['Engineering', 'Product Design', 'Operations'],
    },
    {
      id: 'radio-group',
      name: 'Radio Group',
      desc: 'Clear single-choice option lists.',
      category: 'choice',
      icon: Radio,
      sampleLabel: 'Attendance Mode',
      helper: 'Select exactly one option',
      badge: 'Single Choice',
      options: ['In-Person Session', 'Live Online', 'Recorded Access'],
    },
    {
      id: 'checkbox',
      name: 'Checkbox',
      desc: 'Multi-select preferences and consent.',
      category: 'choice',
      icon: CheckSquare,
      sampleLabel: 'Topics of Interest',
      helper: 'Select one or more options',
      badge: 'Multi-Select',
      options: ['Form Automation', 'Excel Reporting', 'KYC Security'],
    },
    {
      id: 'file-upload',
      name: 'File Upload',
      desc: 'Validated document attachments up to 5 MB.',
      category: 'verified',
      icon: FileUp,
      sampleLabel: 'Supporting Document (PDF / Image)',
      helper: 'Allowed types validated · Up to 5 MB',
      badge: 'Max 5 MB',
    },
    {
      id: 'pan-card',
      name: 'PAN Card',
      desc: 'Encrypted and masked KYC identifier.',
      category: 'verified',
      icon: CreditCard,
      protectedField: true,
      techLabel: 'AES-256-GCM',
      sampleLabel: 'PAN Card Number',
      helper: 'Encrypted with AES-256-GCM at rest · Masked in responses & exports',
      badge: 'AES-256-GCM',
    },
    {
      id: 'aadhaar-number',
      name: 'Aadhaar Number',
      desc: '12-digit encrypted and masked KYC input.',
      category: 'verified',
      icon: Fingerprint,
      protectedField: true,
      techLabel: 'AES-256-GCM',
      sampleLabel: 'Aadhaar Number',
      helper: '12-digit KYC input · Encrypted with AES-256-GCM & masked by default',
      badge: 'AES-256-GCM',
    },
  ];

  const filteredFields = fieldCapabilities.filter((item) => item.category === fieldCategory);
  const activeField =
    fieldCapabilities.find((item) => item.id === selectedFieldId) || filteredFields[0];

  const handleSelectFieldCategory = (catId) => {
    setFieldCategory(catId);
    const firstInCategory = fieldCapabilities.find((item) => item.category === catId);
    if (firstInCategory) {
      setSelectedFieldId(firstInCategory.id);
    }
  };

  const useCases = [
    {
      id: 'feedback',
      title: 'Feedback Forms',
      desc: 'Post-event surveys and product feedback loops.',
      icon: MessageSquare,
      tag: 'Textarea · Radio Group',
      sample: 'How helpful was today’s session?',
    },
    {
      id: 'registrations',
      title: 'Registrations',
      desc: 'Workshops, campus admissions, and event sign-ups.',
      icon: UserPlus,
      tag: 'Email · Dropdown · Date',
      sample: 'Select workshop track & seat date',
    },
    {
      id: 'surveys',
      title: 'Surveys',
      desc: 'Structured research questionnaires with clean choices.',
      icon: ClipboardList,
      tag: 'Checkbox · Number',
      sample: 'Multi-select preferences & ratings',
    },
    {
      id: 'intake',
      title: 'Client Intake',
      desc: 'Agency onboarding briefs and project checklists.',
      icon: Briefcase,
      tag: 'Short Text · File Upload',
      sample: 'Upload project brief (PDF, max 5 MB)',
    },
    {
      id: 'kyc',
      title: 'Verified KYC',
      desc: 'Encrypted PAN, Aadhaar, and document collection.',
      icon: ShieldCheck,
      tag: 'AES-256-GCM · Masked Export',
      sample: 'ABCDE****F · XXXX-XXXX-4821',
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
      detail: 'Server-side checks validate required fields, file types, sizes, and submission request rates.',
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

  const sampleResponses = [
    {
      id: 'aarav',
      respondent: 'Aarav Patil',
      email: 'aarav.patil@example.com',
      formName: 'Sample Registration Form',
      submitted: '11 Dec, 10:14 AM',
      status: 'Verified',
      panMasked: 'ABCDE****F',
      aadhaarMasked: 'XXXX-XXXX-4821',
      track: 'Full-Stack Workshop',
    },
    {
      id: 'neha',
      respondent: 'Neha Sharma',
      email: 'neha.sharma@example.com',
      formName: 'Sample Registration Form',
      submitted: '10 Dec, 04:42 PM',
      status: 'Verified',
      panMasked: 'PQRSX****K',
      aadhaarMasked: 'XXXX-XXXX-9012',
      track: 'UI/UX Design Track',
    },
    {
      id: 'rohan',
      respondent: 'Rohan Deshmukh',
      email: 'rohan.d@example.com',
      formName: 'Sample Feedback Form',
      submitted: '09 Dec, 02:15 PM',
      status: 'Submitted',
      panMasked: '—',
      aadhaarMasked: '—',
      track: 'Product Feedback',
    },
  ];

  const filteredSampleResponses = sampleResponses.filter((row) => {
    const matchesForm =
      responseFormFilter === 'all' || row.formName === responseFormFilter;
    const q = responseSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.respondent.toLowerCase().includes(q) ||
      row.email.toLowerCase().includes(q) ||
      row.formName.toLowerCase().includes(q);
    return matchesForm && matchesSearch;
  });

  const activeSampleResponse =
    sampleResponses.find((r) => r.id === selectedSampleId) ||
    filteredSampleResponses[0] ||
    sampleResponses[0];

  const excelPreviewRows =
    excelExportScope === 'filtered'
      ? filteredSampleResponses
      : sampleResponses;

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

  const activeSceneMeta = SHOWCASE_SCENES.find((s) => s.id === activeScene) || SHOWCASE_SCENES[0];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip">
      {/* =====================================================================
          1. SIGNATURE SPLIT HERO — EDITORIAL LEFT + LAYERED STUDIO RIGHT
      ====================================================================== */}
      <section className="relative pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        {/* Subtle architectural dot backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 cf-dot-grid opacity-60"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT: Editorial Typography + Clear CTA Hierarchy */}
            <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
              <div className="cf-enter inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#475569] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>CloudForms · CloudRegex Infotech</span>
              </div>

              <h1 className="cf-enter-delay-1 font-display text-4xl sm:text-5xl xl:text-[56px] font-semibold tracking-tight leading-[1.06] text-[#0F172A]">
                Build Intelligent Forms.{' '}
                <span className="block text-[#4F46E5] mt-1">Collect Smarter.</span>
              </h1>

              <p className="cf-enter-delay-2 text-base sm:text-[17px] text-[#64748B] leading-relaxed max-w-xl mx-auto lg:mx-0">
                Built for teams, educators, and agencies who need structured data without friction. Design validated forms, encrypt PAN &amp; Aadhaar KYC fields, publish instant links, and export clean Excel workbooks.
              </p>

              <div className="cf-enter-delay-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <Button asChild size="lg" className="w-full sm:w-auto h-12 px-7">
                  <Link to={startPath}>
                    Create Your First Form
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full sm:w-auto h-12 px-6">
                  <a href="#product-showcase">Explore the Platform</a>
                </Button>
              </div>

              {/* Technical capability pills */}
              <div className="cf-enter-delay-3 pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />5 free lifetime forms
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />11 validated field types
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />AES-256-GCM KYC
                </span>
              </div>
            </div>

            {/* RIGHT: Layered Interactive CloudForms Studio Frame */}
            <div className="lg:col-span-7 cf-enter-delay-2">
              <div className="rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] overflow-hidden">
                {/* Studio Top Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 border-b border-[#E2E8F0] bg-[#F1F5F9]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/80" />
                    </div>
                    <span className="text-[11px] font-mono text-[#64748B] truncate">
                      studio / client-onboarding
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Live Theme Dots */}
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2E8F0] px-2.5 py-1">
                      <span className="text-[10px] font-semibold text-[#64748B] hidden sm:inline">Theme</span>
                      {HERO_ACCENTS.map((acc) => (
                        <button
                          key={acc.name}
                          type="button"
                          aria-label={`Use ${acc.name} theme`}
                          onClick={() => setHeroAccent(acc)}
                          className={`w-3 h-3 rounded-full transition-transform duration-micro cursor-pointer ${
                            heroAccent.name === acc.name
                              ? 'scale-125 ring-2 ring-offset-1 ring-[#0F172A]/25'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: acc.hex }}
                        />
                      ))}
                    </div>

                    {/* Studio vs Public Preview Mode Toggle */}
                    <div className="inline-flex rounded-lg bg-white border border-[#E2E8F0] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setHeroViewMode('studio')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          heroViewMode === 'studio'
                            ? 'bg-[#0F172A] text-white'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroViewMode('preview')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          heroViewMode === 'preview'
                            ? 'bg-[#4F46E5] text-white'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        <span>Live</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Studio Workspace Body */}
                {heroViewMode === 'studio' ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
                    {/* Left: Click-to-Add Field Library */}
                    <div className="md:col-span-4 p-4 bg-[#F8FAFC] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Add Fields
                        </span>
                        <span className="text-[10px] font-mono text-[#4F46E5] font-semibold">
                          {heroFields.length} active
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5">
                        {HERO_ADDABLE_FIELDS.map((item) => {
                          const added = heroFields.some((f) => f.id === item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleAddHeroField(item)}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-all duration-micro cursor-pointer text-left ${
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

                      {/* Mini Inspector */}
                      {selectedHeroField && (
                        <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                            Inspector · {selectedHeroField.typeLabel}
                          </span>
                          <div className="rounded-lg bg-white border border-[#E2E8F0] px-2.5 py-2 flex items-center justify-between text-xs">
                            <span className="font-medium text-[#0F172A]">Required</span>
                            <button
                              type="button"
                              onClick={toggleHeroRequired}
                              aria-pressed={selectedHeroField.required}
                              className={`w-8 h-4.5 rounded-full transition-colors duration-micro relative cursor-pointer ${
                                selectedHeroField.required ? 'bg-[#4F46E5]' : 'bg-[#CBD5E1]'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-all duration-micro ${
                                  selectedHeroField.required ? 'left-[16px]' : 'left-0.5'
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right: Interactive Paper Form Canvas */}
                    <div className="md:col-span-8 p-5 sm:p-6 cf-dot-grid flex items-center justify-center">
                      <div className="w-full rounded-xl bg-white border border-[#E2E8F0] shadow-card overflow-hidden">
                        <div
                          className="h-1.5 w-full transition-colors duration-micro"
                          style={{ backgroundColor: heroAccent.hex }}
                        />
                        <div className="p-4 sm:p-5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h2 className="font-display text-base font-bold text-[#0F172A]">
                                Client Onboarding &amp; KYC
                              </h2>
                              <p className="text-[11px] text-[#64748B]">
                                Click a field to inspect rules or add more from the left.
                              </p>
                            </div>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0"
                              style={{ backgroundColor: heroAccent.soft, color: heroAccent.hex }}
                            >
                              {heroAccent.name}
                            </span>
                          </div>

                          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                            {heroFields.map((field) => {
                              const isSelected = selectedHeroField?.id === field.id;
                              return (
                                <button
                                  key={field.id}
                                  type="button"
                                  onClick={() => setSelectedHeroId(field.id)}
                                  className={`w-full text-left rounded-lg border px-3 py-2 transition-all duration-micro cursor-pointer ${
                                    isSelected
                                      ? 'border-[#4F46E5] bg-[#EEF2FF]/45 ring-2 ring-[#4F46E5]/15'
                                      : 'border-[#E2E8F0] bg-[#F8FAFC]/70 hover:border-[#CBD5E1]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#0F172A]">
                                      {field.label}{' '}
                                      {field.required && <span className="text-[#4F46E5]">*</span>}
                                    </span>
                                    {field.encrypted && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#10B981] bg-[#ECFDF5] px-1.5 py-0.5 rounded">
                                        <Lock className="w-2.5 h-2.5" />
                                        AES-256
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                                    {field.sample}
                                  </p>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] font-mono text-[#64748B]">
                              reCAPTCHA v3 · Server validated
                            </span>
                            <span
                              className="inline-flex items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors duration-micro"
                              style={{ backgroundColor: heroAccent.hex }}
                            >
                              Submit
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Published Public View inside Hero Frame */
                  <div className="p-5 sm:p-8 cf-dot-grid flex justify-center">
                    <div className="w-full max-w-md rounded-xl bg-white border border-[#E2E8F0] shadow-card overflow-hidden">
                      <div className="h-1.5 w-full" style={{ backgroundColor: heroAccent.hex }} />
                      <div className="p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                          <div>
                            <h2 className="font-display text-lg font-bold text-[#0F172A]">
                              Client Onboarding &amp; KYC
                            </h2>
                            <p className="text-[11px] font-mono text-[#64748B]">
                              /public/forms/client-onboarding
                            </p>
                          </div>
                          <Badge variant="success">Published</Badge>
                        </div>
                        <div className="space-y-2.5">
                          {heroFields.map((field) => (
                            <div key={field.id} className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                                <span>
                                  {field.label}{' '}
                                  {field.required && <span className="text-[#4F46E5]">*</span>}
                                </span>
                                {field.encrypted && (
                                  <span className="text-[10px] font-mono text-[#10B981]">Encrypted</span>
                                )}
                              </div>
                              <div className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center text-xs font-mono text-[#64748B]">
                                {field.sample}
                              </div>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setHeroViewMode('studio')}
                          className="w-full h-10 rounded-lg text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
                          style={{ backgroundColor: heroAccent.hex }}
                        >
                          Back to Studio Editor
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. SIGNATURE 5-SCENE INTERACTIVE PRODUCT SHOWCASE (Deep Slate Band)
      ====================================================================== */}
      <section id="product-showcase" className="scroll-mt-20 py-20 lg:py-24 bg-[#0F172A] text-[#F8FAFC]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#818CF8]">
                Inside CloudForms
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                One cohesive workflow from first field to Excel workbook
              </h2>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Explore each stage of the CloudForms product experience below.
              </p>
            </div>
          </div>

          {/* 5-Scene Interactive Switcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Navigation Rail */}
            <div className="lg:col-span-4 flex flex-col gap-2">
              {SHOWCASE_SCENES.map((scene) => {
                const Icon = scene.icon;
                const isActive = activeScene === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setActiveScene(scene.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-all duration-micro cursor-pointer ${
                      isActive
                        ? 'border-[#4F46E5] bg-[#1E293B] shadow-[0_10px_30px_-10px_rgba(79,70,229,0.45)]'
                        : 'border-white/10 bg-[#1E293B]/40 hover:bg-[#1E293B]/75 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-[#4F46E5] text-white' : 'bg-white/5 text-[#94A3B8]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#818CF8] block">
                          {scene.badge}
                        </span>
                        <p className="text-sm font-bold text-white truncate">{scene.title}</p>
                      </div>
                    </div>
                    {isActive && (
                      <p className="text-xs text-[#94A3B8] leading-relaxed mt-2.5 pl-12">
                        {scene.desc}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Product Stage */}
            <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#1E293B] p-5 sm:p-7 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div>
                  <span className="text-[11px] font-mono text-[#818CF8]">{activeSceneMeta.badge}</span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    {activeSceneMeta.title}
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#94A3B8] rounded-full border border-white/10 bg-[#0F172A] px-3 py-1">
                  Real CloudForms Capability
                </span>
              </div>

              <div className="py-6 flex-1 flex items-center justify-center">
                {/* SCENE A: FORM BUILDER */}
                {activeScene === 'builder' && (
                  <div className="w-full rounded-xl bg-white text-[#0F172A] border border-[#E2E8F0] overflow-hidden shadow-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
                      <div className="sm:col-span-4 p-4 bg-[#F8FAFC] space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Field Library (11)
                        </p>
                        {['Short Text', 'Email', 'Dropdown', 'File Upload', 'PAN Card', 'Aadhaar'].map((f) => (
                          <div
                            key={f}
                            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium flex items-center justify-between"
                          >
                            <span>{f}</span>
                            <Plus className="w-3 h-3 text-[#4F46E5]" />
                          </div>
                        ))}
                      </div>
                      <div className="sm:col-span-8 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-base font-bold">Vendor Onboarding</span>
                          <Badge variant="secondary">Draft</Badge>
                        </div>
                        <div className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFC]">
                          <p className="text-xs font-semibold">Company Name *</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Short Text · Required</p>
                        </div>
                        <div className="rounded-lg border-2 border-[#4F46E5] p-3 bg-[#EEF2FF]/40">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold">PAN Card Number *</p>
                            <span className="text-[10px] font-mono text-[#10B981] font-semibold">AES-256-GCM</span>
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Regex validated · Masked in export</p>
                        </div>
                        <div className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFC]">
                          <p className="text-xs font-semibold">GST Certificate (PDF)</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Allowed: .pdf · Max 5 MB</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE B: CUSTOMIZATION */}
                {activeScene === 'customize' && (
                  <div className="w-full grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                    <div className="sm:col-span-5 space-y-2.5">
                      <p className="text-xs font-semibold text-white">Select Theme Preset</p>
                      <div className="grid grid-cols-2 sm:grid-cols-1 gap-2">
                        {Object.entries(themePalettes).map(([key, palette]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setThemeDemo(key)}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                              themeDemo === key
                                ? 'border-[#4F46E5] bg-[#0F172A] text-white'
                                : 'border-white/10 bg-white/5 text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: palette.primary }}
                            />
                            <span className="truncate">{palette.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="sm:col-span-7 rounded-xl bg-white text-[#0F172A] border border-[#E2E8F0] overflow-hidden shadow-2xl">
                      <div className="h-1.5 w-full transition-colors" style={{ backgroundColor: currentTheme.primary }} />
                      <div className="p-5 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-base">Workshop RSVP</span>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                            style={{ backgroundColor: currentTheme.soft, color: currentTheme.primary }}
                          >
                            {currentTheme.label}
                          </span>
                        </div>
                        <div className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center text-xs text-[#64748B]">
                          Full Name
                        </div>
                        <div className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center text-xs text-[#64748B]">
                          work@company.com
                        </div>
                        <div
                          className="h-9 rounded-lg flex items-center justify-center text-xs font-semibold text-white transition-colors"
                          style={{ backgroundColor: currentTheme.primary }}
                        >
                          Confirm Seat
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE C: PUBLISHING */}
                {activeScene === 'publish' && (
                  <div className="w-full max-w-lg rounded-xl bg-white text-[#0F172A] border border-[#E2E8F0] p-6 space-y-5 shadow-2xl">
                    <div className="flex items-center justify-between">
                      <Badge variant="success">Published</Badge>
                      <span className="text-xs font-mono text-[#64748B]">No respondent login required</span>
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-bold">Your form is live!</h4>
                      <p className="text-xs text-[#64748B] mt-1">
                        Share this public URL across WhatsApp, email, or your website.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1 min-w-0 h-10 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 flex items-center font-mono text-xs truncate">
                        https://cloudforms.app/public/forms/vendor-onboarding
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setSceneCopied(true);
                          setTimeout(() => setSceneCopied(false), 1800);
                        }}
                        className="h-10 px-4 text-xs shrink-0"
                      >
                        {sceneCopied ? (
                          <>
                            <CheckCheck className="w-3.5 h-3.5 text-[#10B981]" />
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
                )}

                {/* SCENE D: RESPONSE MANAGEMENT */}
                {activeScene === 'responses' && (
                  <div className="w-full rounded-xl bg-white text-[#0F172A] border border-[#E2E8F0] overflow-hidden shadow-2xl">
                    <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Search className="w-3.5 h-3.5" />
                        <span>Filter masked responses</span>
                      </div>
                      <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSceneResponseFilter('all')}
                          className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                            sceneResponseFilter === 'all' ? 'bg-[#0F172A] text-white' : 'text-[#64748B]'
                          }`}
                        >
                          All (3)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSceneResponseFilter('kyc')}
                          className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                            sceneResponseFilter === 'kyc' ? 'bg-[#0F172A] text-white' : 'text-[#64748B]'
                          }`}
                        >
                          With KYC (2)
                        </button>
                      </div>
                    </div>
                    <div className="divide-y divide-[#E2E8F0] text-xs">
                      <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">Riya Kulkarni</p>
                          <p className="text-[11px] text-[#64748B]">riya@cloudregex.in</p>
                        </div>
                        <span className="font-mono text-[#10B981] bg-[#ECFDF5] px-2 py-0.5 rounded">
                          PAN: ABCDE****F
                        </span>
                      </div>
                      <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">Karan Mehta</p>
                          <p className="text-[11px] text-[#64748B]">karan@acme.co</p>
                        </div>
                        <span className="font-mono text-[#10B981] bg-[#ECFDF5] px-2 py-0.5 rounded">
                          Aadhaar: XXXX-XXXX-9012
                        </span>
                      </div>
                      {sceneResponseFilter === 'all' && (
                        <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold">Neha Joshi</p>
                            <p className="text-[11px] text-[#64748B]">neha@studio.dev</p>
                          </div>
                          <span className="font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded">
                            Standard fields
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SCENE E: EXCEL EXPORT */}
                {activeScene === 'export' && (
                  <div className="w-full rounded-xl bg-white text-[#0F172A] border border-[#E2E8F0] overflow-hidden shadow-2xl">
                    <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F172A]">
                        vendor-onboarding-responses.xlsx
                      </span>
                      <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSceneExportScope('all')}
                          className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                            sceneExportScope === 'all' ? 'bg-[#4F46E5] text-white' : 'text-[#64748B]'
                          }`}
                        >
                          Export All
                        </button>
                        <button
                          type="button"
                          onClick={() => setSceneExportScope('filtered')}
                          className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                            sceneExportScope === 'filtered' ? 'bg-[#4F46E5] text-white' : 'text-[#64748B]'
                          }`}
                        >
                          Export Filtered
                        </button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F1F5F9] border-b border-[#E2E8F0] text-[#64748B]">
                          <tr>
                            <th className="py-2.5 px-3.5 font-mono">A · Name</th>
                            <th className="py-2.5 px-3.5 font-mono">B · PAN (Masked)</th>
                            <th className="py-2.5 px-3.5 font-mono">C · Formula Guard</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] font-mono text-[11px]">
                          <tr>
                            <td className="py-2.5 px-3.5">Riya Kulkarni</td>
                            <td className="py-2.5 px-3.5 text-[#10B981]">ABCDE****F</td>
                            <td className="py-2.5 px-3.5 text-[#64748B]">Safe text</td>
                          </tr>
                          {sceneExportScope === 'all' && (
                            <tr>
                              <td className="py-2.5 px-3.5">Test Input</td>
                              <td className="py-2.5 px-3.5 text-[#64748B]">—</td>
                              <td className="py-2.5 px-3.5 text-[#4F46E5]">&apos;=CMD() neutralized</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          3. LIGHT EDITORIAL WORKFLOW + DARK PRODUCT CONTRAST
      ====================================================================== */}
      <section id="how-it-works" className="scroll-mt-20 py-20 lg:py-28 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Editorial Section Header */}
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-[#4F46E5]">
              THE CLOUDFORMS WORKFLOW
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold text-[#0F172A] tracking-tight leading-[1.12]">
              From your first idea to actionable data.
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl mx-auto">
              Everything you need to create, publish, manage and export forms — in one seamless workflow.
            </p>
          </div>

          {/* Five Clearly Separated White Bordered Panels */}
          <div className="space-y-6 lg:space-y-8">
            {workflowSteps.map((step, idx) => {
              const Icon = step.icon;
              const isEven = idx % 2 === 1;
              return (
                <div
                  key={step.num}
                  className="group rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 lg:p-10 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.08)] transition-all duration-200 hover:border-[#4F46E5]/60 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-10px_rgba(79,70,229,0.14)]"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    {/* Light Editorial Narrative Column */}
                    <div
                      className={`lg:col-span-5 space-y-4 ${
                        isEven ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[#4F46E5]">
                          {step.num}
                        </span>
                        <div className="h-5 w-px bg-[#CBD5E1]" />
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-widest text-[#4F46E5]">
                          <Icon className="w-3.5 h-3.5 text-[#4F46E5] transition-transform duration-200 group-hover:scale-110" />
                          {step.phase}
                        </span>
                        <span className="rounded-md bg-[#EEF2FF] border border-[#CBD5E1] px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#64748B]">
                          {step.tag}
                        </span>
                      </div>

                      <div className="h-0.5 w-12 rounded-full bg-[#4F46E5] transition-all duration-200 group-hover:w-20" />

                      <h3 className="font-display text-2xl sm:text-[26px] font-bold text-[#0F172A] tracking-tight leading-snug">
                        {step.headline}
                      </h3>
                      <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>

                    {/* Contrasting Dark SaaS Preview Column */}
                    <div
                      className={`lg:col-span-7 ${
                        isEven ? 'lg:order-1' : 'lg:order-2'
                      }`}
                    >
                      {step.visual}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Workflow CTA */}
          <div className="pt-2 flex flex-col items-center text-center gap-3">
            <Button asChild size="lg" className="group h-12 px-8">
              <Link to={startPath}>
                <span>Start building now</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <p className="text-xs font-mono text-[#64748B]">
              5 free lifetime forms · No respondent login required
            </p>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          4. FEATURE HIGHLIGHTS — SPLIT-SCREEN EDITORIAL STORIES
      ====================================================================== */}
      <section id="features" className="scroll-mt-20 py-20 lg:py-24 bg-[#F1F5F9] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Split Story A: Theme & Brand Presets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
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
                        : 'border-[#E2E8F0] bg-white/60 text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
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

            <div className="lg:col-span-7 cf-dot-grid rounded-2xl border border-[#E2E8F0] bg-white/50 p-6 sm:p-10 flex justify-center">
              <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-elevated overflow-hidden">
                <div className="h-1.5 w-full transition-colors duration-micro" style={{ backgroundColor: currentTheme.primary }} />
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-[#0F172A]">
                      Workshop RSVP Form
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0"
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

          {/* Split Story B: Instant Publish & Zero-Friction Public Links */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-12 border-t border-[#CBD5E1]/70">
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
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0284C7]">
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

      {/* =====================================================================
          5. SECTION A — INTERACTIVE FIELD TYPES SHOWCASE (11 FIELD TYPES)
      ====================================================================== */}
      <section id="field-types" className="scroll-mt-20 py-20 lg:py-24 bg-white border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-[#4F46E5]">
                POWERFUL FORM BUILDING
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#0F172A] tracking-tight leading-[1.12]">
                Every field has a purpose.
              </h2>
              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                From simple contact details to sensitive KYC information, build forms that collect exactly what your workflow needs.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start lg:self-auto rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-mono font-bold text-[#0F172A]">
              <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />
              <span>11 FIELD TYPES</span>
            </div>
          </div>

          {/* Interactive Split Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Category Tabs + Field Selector List */}
            <div className="lg:col-span-5 space-y-4">
              {/* 3 Category Tabs */}
              <div
                role="tablist"
                aria-label="Field categories"
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1F5F9] p-1 border border-[#E2E8F0]"
              >
                {fieldCategories.map((cat) => {
                  const isActive = fieldCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectFieldCategory(cat.id)}
                      className={`px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all duration-micro cursor-pointer truncate ${
                        isActive
                          ? 'bg-[#4F46E5] text-white shadow-2xs'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Compact Field List */}
              <div className="space-y-2">
                {filteredFields.map((field) => {
                  const Icon = field.icon;
                  const isSelected = activeField?.id === field.id;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => setSelectedFieldId(field.id)}
                      className={`w-full text-left rounded-xl border p-3.5 sm:p-4 flex items-start gap-3.5 transition-all duration-micro cursor-pointer ${
                        isSelected
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/55 shadow-[0_4px_14px_-4px_rgba(79,70,229,0.2)]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC]/70 hover:bg-white hover:border-[#CBD5E1]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-micro ${
                          isSelected
                            ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                            : 'bg-white border-[#E2E8F0] text-[#4F46E5]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#0F172A]">{field.name}</span>
                          {field.techLabel && (
                            <span className="rounded bg-[#ECFDF5] border border-[#10B981]/25 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#10B981]">
                              {field.techLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5 leading-snug">{field.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: Live Form Field Preview Panel */}
            <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] cf-dot-grid p-5 sm:p-8 lg:p-10">
              {activeField && (
                <div className="w-full max-w-lg mx-auto rounded-2xl bg-white border border-[#E2E8F0] shadow-elevated overflow-hidden">
                  <div className="h-1.5 w-full bg-[#4F46E5]" />
                  <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#64748B]">
                        Field Preview
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="text-xs font-semibold text-[#0F172A]">{activeField.name}</span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold ${
                        activeField.protectedField
                          ? 'bg-[#ECFDF5] text-[#10B981] border border-[#10B981]/25'
                          : 'bg-[#EEF2FF] text-[#4F46E5]'
                      }`}
                    >
                      {activeField.badge}
                    </span>
                  </div>

                  <div className="p-5 sm:p-7 space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-sm font-semibold text-[#0F172A]">
                          {activeField.sampleLabel} <span className="text-[#4F46E5]">*</span>
                        </label>
                        {activeField.protectedField && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#10B981] font-semibold">
                            <Lock className="w-3 h-3" />
                            Encrypted
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B]">{activeField.desc}</p>
                    </div>

                    {/* Field-Specific Realistic Preview */}
                    {activeField.id === 'short-text' && (
                      <div className="h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 flex items-center text-sm text-[#0F172A]">
                        Aarav Deshmukh
                      </div>
                    )}

                    {activeField.id === 'email' && (
                      <div className="space-y-1.5">
                        <div className="h-11 rounded-[10px] border border-[#4F46E5] ring-2 ring-[#4F46E5]/15 bg-white px-3.5 flex items-center justify-between text-sm text-[#0F172A]">
                          <span>aarav@cloudregex.in</span>
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                        </div>
                        <p className="text-[11px] font-mono text-[#10B981]">Valid email format</p>
                      </div>
                    )}

                    {activeField.id === 'number' && (
                      <div className="h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 flex items-center justify-between font-mono text-sm text-[#0F172A]">
                        <span>24</span>
                        <span className="text-[11px] text-[#64748B]">Numeric</span>
                      </div>
                    )}

                    {activeField.id === 'textarea' && (
                      <div className="min-h-[96px] rounded-[10px] border border-[#CBD5E1] bg-white p-3.5 text-sm text-[#64748B] leading-relaxed">
                        Collecting onboarding documents and verified KYC details for our Q1 cohort...
                      </div>
                    )}

                    {activeField.id === 'date' && (
                      <div className="h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 flex items-center justify-between font-mono text-sm text-[#0F172A]">
                        <span>2026-12-18</span>
                        <CalendarDays className="w-4 h-4 text-[#4F46E5]" />
                      </div>
                    )}

                    {activeField.id === 'dropdown' && (
                      <div className="space-y-2">
                        <div className="h-11 rounded-[10px] border border-[#4F46E5] bg-white px-3.5 flex items-center justify-between text-sm text-[#0F172A]">
                          <span>Engineering</span>
                          <ChevronDown className="w-4 h-4 text-[#64748B]" />
                        </div>
                        <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] divide-y divide-[#E2E8F0] text-xs">
                          {activeField.options.map((opt, idx) => (
                            <div
                              key={opt}
                              className={`px-3.5 py-2 flex items-center justify-between ${
                                idx === 0 ? 'font-semibold text-[#4F46E5] bg-[#EEF2FF]/50' : 'text-[#64748B]'
                              }`}
                            >
                              <span>{opt}</span>
                              {idx === 0 && <Check className="w-3.5 h-3.5" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeField.id === 'radio-group' && (
                      <div className="space-y-2">
                        {activeField.options.map((opt, idx) => (
                          <div
                            key={opt}
                            className={`rounded-[10px] border px-3.5 py-2.5 flex items-center gap-3 text-xs font-medium ${
                              idx === 0
                                ? 'border-[#4F46E5] bg-[#EEF2FF]/45 text-[#0F172A] font-semibold'
                                : 'border-[#E2E8F0] bg-white text-[#64748B]'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                idx === 0 ? 'border-[#4F46E5]' : 'border-[#CBD5E1]'
                              }`}
                            >
                              {idx === 0 && <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />}
                            </span>
                            <span>{opt}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeField.id === 'checkbox' && (
                      <div className="space-y-2">
                        {activeField.options.map((opt, idx) => {
                          const checked = idx < 2;
                          return (
                            <div
                              key={opt}
                              className={`rounded-[10px] border px-3.5 py-2.5 flex items-center gap-3 text-xs font-medium ${
                                checked
                                  ? 'border-[#4F46E5]/60 bg-[#EEF2FF]/35 text-[#0F172A] font-semibold'
                                  : 'border-[#E2E8F0] bg-white text-[#64748B]'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-[#4F46E5] text-white'
                                    : 'border border-[#CBD5E1] bg-white'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span>{opt}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {activeField.id === 'file-upload' && (
                      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
                          <FileUp className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-semibold text-[#0F172A]">
                          Select document to attach
                        </p>
                        <p className="text-[11px] font-mono text-[#64748B]">
                          PDF, PNG, JPG · Max 5 MB per file
                        </p>
                      </div>
                    )}

                    {activeField.id === 'pan-card' && (
                      <div className="space-y-2">
                        <div className="h-11 rounded-[10px] border border-[#10B981]/50 bg-[#ECFDF5]/40 px-3.5 flex items-center justify-between font-mono text-sm text-[#0F172A]">
                          <span>ABCDE****F</span>
                          <span className="text-[10px] font-semibold text-[#10B981]">Masked Preview</span>
                        </div>
                        <p className="text-[11px] font-mono text-[#64748B]">
                          Stored encrypted with AES-256-GCM; masked in tables &amp; exports.
                        </p>
                      </div>
                    )}

                    {activeField.id === 'aadhaar-number' && (
                      <div className="space-y-2">
                        <div className="h-11 rounded-[10px] border border-[#10B981]/50 bg-[#ECFDF5]/40 px-3.5 flex items-center justify-between font-mono text-sm text-[#0F172A]">
                          <span>XXXX-XXXX-4821</span>
                          <span className="text-[10px] font-semibold text-[#10B981]">Masked Preview</span>
                        </div>
                        <p className="text-[11px] font-mono text-[#64748B]">
                          12-digit KYC input encrypted with AES-256-GCM before storage.
                        </p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>{activeField.helper}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          5B. SECTION B — ASYMMETRIC USE CASES GALLERY
      ====================================================================== */}
      <section id="use-cases" className="scroll-mt-20 py-20 lg:py-24 bg-[#F1F5F9] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-[#4F46E5]">
              BUILT FOR REAL WORKFLOWS
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#0F172A] tracking-tight leading-[1.12]">
              One platform. Many possibilities.
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              From everyday feedback to structured registrations and secure KYC collection.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Featured Primary Use Case: Verified KYC */}
            <div className="lg:col-span-5 cf-card-feature rounded-2xl border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="rounded-full bg-[#ECFDF5] border border-[#10B981]/25 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#10B981]">
                    AES-256-GCM
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">Verified KYC</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    Encrypted PAN, Aadhaar, and document collection.
                  </p>
                </div>
              </div>

              {/* Illustrative Mini KYC Form Preview */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B]">
                  <span>Sample KYC Form</span>
                  <span className="text-[#10B981] font-semibold">Masked Output</span>
                </div>
                <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">PAN Card</span>
                  <span className="font-mono text-[#10B981]">ABCDE****F</span>
                </div>
                <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">Aadhaar</span>
                  <span className="font-mono text-[#10B981]">XXXX-XXXX-4821</span>
                </div>
                <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">Address Proof</span>
                  <span className="font-mono text-[#64748B]">PDF · 5 MB max</span>
                </div>
              </div>
            </div>

            {/* Secondary 2x2 Editorial Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {useCases
                .filter((uc) => uc.id !== 'kyc')
                .map((uc) => {
                  const Icon = uc.icon;
                  return (
                    <div
                      key={uc.id}
                      className="cf-card-feature rounded-2xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between space-y-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#4F46E5] flex items-center justify-center">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-[10px] font-mono text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded">
                            {uc.tag}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="font-display text-lg font-bold text-[#0F172A]">{uc.title}</h3>
                          <p className="text-xs text-[#64748B] leading-relaxed">{uc.desc}</p>
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px] font-mono text-[#475569] truncate">
                        {uc.sample}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          6. STAGE 8E — PREMIUM RESPONSES & EXCEL EXPORT SHOWCASE
      ====================================================================== */}
      <section id="responses-export" className="scroll-mt-20 py-20 lg:py-28 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Section Heading */}
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-[#4F46E5]">
              RESPONSE MANAGEMENT
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0F172A] tracking-tight leading-[1.12]">
              Every response. Organized and ready to use.
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Review submissions, find the information you need and export structured Excel workbooks — all from one workspace.
            </p>
          </div>

          {/* 1. Wide Dark Dashboard Preview */}
          <div className="rounded-[22px] border border-[#334155] bg-[#0F172A] shadow-[0_22px_50px_-15px_rgba(15,23,42,0.4)] overflow-hidden">
            {/* Dashboard Top Header */}
            <div className="px-5 sm:px-7 py-4 bg-[#1E293B] border-b border-[#334155] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display text-base sm:text-lg font-bold text-white">
                  Responses Overview
                </span>
                <span className="rounded-full bg-[#4F46E5]/20 border border-[#818CF8]/40 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#818CF8]">
                  Illustrative Sample ({filteredSampleResponses.length} shown)
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#151F30] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1]">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Excel Export Ready</span>
              </span>
            </div>

            {/* Search & Form Filter Bar */}
            <div className="px-5 sm:px-7 py-3.5 bg-[#151F30] border-b border-[#334155] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={responseSearch}
                  onChange={(e) => setResponseSearch(e.target.value)}
                  placeholder="Search sample responses by name or email..."
                  aria-label="Search sample responses"
                  className="w-full h-9 rounded-lg border border-[#334155] bg-[#0F172A] pl-9 pr-3 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#818CF8]"
                />
              </div>

              <div className="inline-flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All Forms' },
                  { id: 'Sample Registration Form', label: 'Sample Registration Form' },
                  { id: 'Sample Feedback Form', label: 'Sample Feedback Form' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setResponseFormFilter(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      responseFormFilter === opt.id
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-[#1E293B] border border-[#334155] text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Dark Response Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151F30] border-b border-[#334155] text-[#94A3B8] font-mono text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5 sm:px-7 font-semibold">Respondent</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Submitted</th>
                    <th className="py-3 px-5 sm:px-7 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#334155]">
                  {filteredSampleResponses.length > 0 ? (
                    filteredSampleResponses.map((row) => {
                      const isSelected = activeSampleResponse?.id === row.id;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedSampleId(row.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#1E293B]'
                              : 'hover:bg-[#151F30]'
                          }`}
                        >
                          <td className="py-3.5 px-5 sm:px-7 font-semibold text-white whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  isSelected ? 'bg-[#818CF8]' : 'bg-[#334155]'
                                }`}
                              />
                              <span>{row.respondent}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#CBD5E1] whitespace-nowrap">{row.email}</td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-[#94A3B8] whitespace-nowrap">
                            {row.submitted}
                          </td>
                          <td className="py-3.5 px-5 sm:px-7 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold ${
                                row.status === 'Verified'
                                  ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30'
                                  : 'bg-[#818CF8]/15 text-[#818CF8] border border-[#818CF8]/30'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-6 px-6 text-center text-xs text-[#94A3B8]">
                        No sample rows match your search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Separate Split Layout: Response Detail Preview + Excel Export Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* LEFT: Response Detail Preview (Dark Interface) */}
            <div className="lg:col-span-5 rounded-[20px] border border-[#334155] bg-[#0F172A] p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-[0_16px_36px_-12px_rgba(15,23,42,0.35)]">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#334155]">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#818CF8] block">
                      Response Detail Preview
                    </span>
                    <h3 className="font-display text-lg font-bold text-white mt-0.5">
                      {activeSampleResponse.respondent}
                    </h3>
                  </div>
                  <span className="rounded-md bg-[#1E293B] border border-[#334155] px-2.5 py-1 text-[10px] font-mono text-[#CBD5E1]">
                    Sample Entry
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="rounded-xl border border-[#334155] bg-[#151F30] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8]">Form</span>
                    <span className="font-semibold text-white text-right">{activeSampleResponse.formName}</span>
                  </div>
                  <div className="rounded-xl border border-[#334155] bg-[#151F30] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8]">Email</span>
                    <span className="font-mono text-[#CBD5E1] text-right truncate">{activeSampleResponse.email}</span>
                  </div>
                  <div className="rounded-xl border border-[#334155] bg-[#151F30] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8]">Selection</span>
                    <span className="text-white text-right">{activeSampleResponse.track}</span>
                  </div>
                  <div className="rounded-xl border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8]">PAN (Masked)</span>
                    <span className="font-mono font-semibold text-[#34D399]">{activeSampleResponse.panMasked}</span>
                  </div>
                  <div className="rounded-xl border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8]">Aadhaar (Masked)</span>
                    <span className="font-mono font-semibold text-[#34D399]">{activeSampleResponse.aadhaarMasked}</span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#334155]">
                Sensitive KYC fields are encrypted at rest (AES-256-GCM) and masked by default.
              </p>
            </div>

            {/* RIGHT: Excel Export Feature Showcase */}
            <div className="lg:col-span-7 rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.08)]">
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#059669]">
                  ExcelJS Workbook Export
                </span>
                <h3 className="font-display text-2xl sm:text-[26px] font-bold text-[#0F172A] tracking-tight">
                  Your responses. Ready for spreadsheets.
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Export every submission or only the responses matching your current filters, with formula-safe Excel workbooks.
                </p>
              </div>

              {/* Dark Frame Around White Spreadsheet Surface */}
              <div className="rounded-2xl border border-[#334155] bg-[#0F172A] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                    <span className="font-mono text-xs font-semibold text-white">
                      responses-export.xlsx
                    </span>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#334155] bg-[#1E293B] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setExcelExportScope('all')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        excelExportScope === 'all'
                          ? 'bg-[#10B981] text-[#0F172A]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      All Responses
                    </button>
                    <button
                      type="button"
                      onClick={() => setExcelExportScope('filtered')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        excelExportScope === 'filtered'
                          ? 'bg-[#10B981] text-[#0F172A]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      Filtered Responses
                    </button>
                  </div>
                </div>

                {/* White Spreadsheet Surface */}
                <div className="rounded-xl border border-[#CBD5E1] bg-white overflow-x-auto">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[#ECFDF5] border-b border-[#CBD5E1] text-[#0F172A] font-mono">
                      <tr className="divide-x divide-[#CBD5E1]">
                        <th className="py-2 px-3 font-semibold">Respondent</th>
                        <th className="py-2 px-3 font-semibold">Email</th>
                        <th className="py-2 px-3 font-semibold">PAN (Masked)</th>
                        <th className="py-2 px-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#0F172A]">
                      {excelPreviewRows.map((row) => (
                        <tr key={row.id} className="divide-x divide-[#E2E8F0] hover:bg-[#F8FAFC]">
                          <td className="py-2 px-3 font-medium whitespace-nowrap">{row.respondent}</td>
                          <td className="py-2 px-3 text-[#475569] whitespace-nowrap">{row.email}</td>
                          <td className="py-2 px-3 font-mono text-[#059669] whitespace-nowrap">{row.panMasked}</td>
                          <td className="py-2 px-3 font-mono text-[#4F46E5] whitespace-nowrap">{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[11px] font-mono text-[#94A3B8] px-1">
                  Illustrative preview · Workspace exports generate real formula-safe .xlsx files.
                </p>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          7. STAGE 8F — PREMIUM SECURITY & DATA PROTECTION SHOWCASE
      ====================================================================== */}
      <section id="security" className="scroll-mt-20 py-20 lg:py-28 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Section Heading */}
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-[#4F46E5]">
              SECURITY BY DESIGN
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0F172A] tracking-tight leading-[1.12]">
              Sensitive data deserves a safer workflow.
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              CloudForms combines encryption, authentication and server-side protections to help safeguard form submissions and sensitive information.
            </p>
          </div>

          {/* Main Dark Security Visualization */}
          <div className="rounded-[22px] border border-[#334155] bg-[#0F172A] p-5 sm:p-8 shadow-[0_22px_50px_-15px_rgba(15,23,42,0.4)] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#334155]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#818CF8]" />
                <span className="font-display text-base sm:text-lg font-bold text-white">
                  Data Protection Flow
                </span>
              </div>
              <span className="rounded-full border border-[#334155] bg-[#1E293B] px-3 py-1 text-[11px] font-mono text-[#CBD5E1]">
                Illustrative Example
              </span>
            </div>

            {/* Connected 5-Stage Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 items-stretch">
              {[
                { step: '01', label: 'FORM SUBMISSION', sub: 'Public form input', icon: SquarePen },
                { step: '02', label: 'SERVER-SIDE VALIDATION', sub: 'Schema & file checks', icon: Server },
                { step: '03', label: 'ACCESS & ABUSE PROTECTION', sub: 'reCAPTCHA v3 & rate limits', icon: Bot },
                { step: '04', label: 'SENSITIVE DATA ENCRYPTION', sub: 'AES-256-GCM at rest', icon: KeyRound, highlight: true },
                { step: '05', label: 'MASKED RESPONSE DISPLAY', sub: 'Masked KYC in views & .xlsx', icon: Lock, success: true },
              ].map((stage) => {
                const Icon = stage.icon;
                return (
                  <div
                    key={stage.step}
                    className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 transition-colors duration-200 ${
                      stage.highlight
                        ? 'border-[#818CF8]/70 bg-[#1E293B]'
                        : 'border-[#334155] bg-[#151F30]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#818CF8]">{stage.step}</span>
                      <Icon className={`w-4 h-4 ${stage.success ? 'text-[#34D399]' : 'text-[#818CF8]'}`} />
                    </div>
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] font-bold tracking-wide text-white leading-snug">
                        {stage.label}
                      </p>
                      <p className="text-[11px] text-[#CBD5E1]">{stage.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Illustrative Example Strip */}
            <div className="rounded-xl border border-[#334155] bg-[#151F30] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5">
                <span className="text-[10px] font-mono uppercase text-[#CBD5E1] block">Illustrative Input</span>
                <span className="font-mono text-white font-semibold mt-0.5 block">PAN / Aadhaar KYC Field</span>
              </div>
              <div className="rounded-lg border border-[#818CF8]/50 bg-[#1E293B] px-3.5 py-2.5">
                <span className="text-[10px] font-mono uppercase text-[#818CF8] block">Encrypted Envelope</span>
                <span className="font-mono text-white font-semibold mt-0.5 block">AES-256-GCM Ciphertext</span>
              </div>
              <div className="rounded-lg border border-[#34D399]/40 bg-[#1E293B] px-3.5 py-2.5">
                <span className="text-[10px] font-mono uppercase text-[#34D399] block">Masked Display</span>
                <span className="font-mono text-[#34D399] font-semibold mt-0.5 block">ABCDE****F · XXXX-XXXX-4821</span>
              </div>
            </div>
          </div>

          {/* Four Distinct Editorial Security Layers (Asymmetric 2-Row Composition) */}
          <div className="space-y-6">
            {/* Row 1: 7 cols (AES-256-GCM) + 5 cols (JWT Authentication) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* A. AES-256-GCM ENCRYPTION */}
              <div className="lg:col-span-7 rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-[#4F46E5]/55">
                <div className="space-y-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
                    A · AES-256-GCM ENCRYPTION
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                    Sensitive data, protected.
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    PAN and Aadhaar values are encrypted using AES-256-GCM and masked in response views.
                  </p>
                </div>

                <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-[#CBD5E1]">PAN (Masked)</span>
                    <span className="font-mono font-semibold text-[#34D399]">ABCDE****F</span>
                  </div>
                  <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-[#CBD5E1]">Aadhaar (Masked)</span>
                    <span className="font-mono font-semibold text-[#34D399]">XXXX-XXXX-4821</span>
                  </div>
                </div>
              </div>

              {/* B. JWT AUTHENTICATION */}
              <div className="lg:col-span-5 rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-[#4F46E5]/55">
                <div className="space-y-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
                    B · JWT AUTHENTICATION
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                    Authenticated access.
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    JWT-based authentication helps protect access to authorized CloudForms workspaces and APIs.
                  </p>
                </div>

                <div className="rounded-xl border border-[#334155] bg-[#0F172A] px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-mono text-white">
                    <Lock className="w-3.5 h-3.5 text-[#818CF8]" />
                    Signed Bearer Session
                  </span>
                  <span className="font-mono text-[11px] text-[#34D399]">Authorized</span>
                </div>
              </div>
            </div>

            {/* Row 2: 5 cols (Google reCAPTCHA v3) + 7 cols (Server-Side Validation & Ownership) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* C. GOOGLE reCAPTCHA v3 */}
              <div className="lg:col-span-5 rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-[#4F46E5]/55">
                <div className="space-y-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
                    C · GOOGLE reCAPTCHA v3
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                    Protection against automated abuse.
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Google reCAPTCHA v3 helps assess suspicious form-submission activity.
                  </p>
                </div>

                <div className="rounded-xl border border-[#334155] bg-[#0F172A] px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-mono text-white">
                    <Bot className="w-3.5 h-3.5 text-[#818CF8]" />
                    Risk Assessment Token
                  </span>
                  <span className="font-mono text-[11px] text-[#818CF8]">Server-verified</span>
                </div>
              </div>

              {/* D. SERVER-SIDE VALIDATION & OWNERSHIP */}
              <div className="lg:col-span-7 rounded-[20px] border border-[#CBD5E1] bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-[#4F46E5]/55">
                <div className="space-y-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
                    D · SERVER-SIDE VALIDATION &amp; OWNERSHIP
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                    Validation where it matters.
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Server-side validation and ownership checks help ensure requests are processed according to the application&apos;s rules and permissions.
                  </p>
                </div>

                <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-[#CBD5E1]">Schema Rules</span>
                    <span className="font-mono text-[#34D399]">Enforced</span>
                  </div>
                  <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-[#CBD5E1]">Workspace Scope</span>
                    <span className="font-mono text-[#818CF8]">Owner-isolated</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Refined Technical Trust Indicators Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {[
              'AES-256-GCM',
              'JWT Authentication',
              'Google reCAPTCHA v3',
              'Server-side Validation',
              'Masked Sensitive Data',
            ].map((label) => (
              <span
                key={label}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-mono font-medium text-[#0F172A]"
              >
                {label}
              </span>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          8. PRICING — HONEST FREE & PRO PLANS
      ====================================================================== */}
      <section id="pricing" className="scroll-mt-20 py-20 lg:py-24 bg-white border-b border-[#E2E8F0]">
        <RevealBlock className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#4F46E5]">
              Transparent Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
              Start free, upgrade when you need unlimited scale
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="cf-card-pricing rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-7 flex flex-col justify-between space-y-6">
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
              <Button asChild variant="outline" className="w-full h-11 font-semibold">
                <Link to={startPath}>Start Free</Link>
              </Button>
            </div>

            <div className="cf-card-pricing cf-card-glow rounded-2xl border-2 border-[#4F46E5] bg-white p-7 flex flex-col justify-between space-y-6">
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
              <Button asChild className="w-full h-11 font-semibold">
                <Link to="/pricing">View Plans &amp; Upgrade</Link>
              </Button>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          9. FAQ + 10. CLOSING EDITORIAL CTA
      ====================================================================== */}
      <section id="faq" className="scroll-mt-20 py-20 bg-[#F8FAFC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-6">
            <div className="text-center space-y-1.5">
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#4F46E5]">FAQ</p>
              <h2 className="font-display text-3xl font-semibold text-[#0F172A]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0] overflow-hidden shadow-2xs">
              {faqs.map((faq, idx) => {
                const isOpen = activeFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors duration-micro cursor-pointer"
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

          {/* 10. Strong Final CTA */}
          <div
            id="about"
            className="scroll-mt-20 rounded-2xl border border-[#1E293B] bg-[#0F172A] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-elevated"
          >
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#818CF8]">
                CloudRegex Infotech Pvt Ltd
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Your Next Form Starts Here.
              </h2>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                Launch your first encrypted form in minutes with 5 free lifetime forms and instant Excel export.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 w-full md:w-auto">
              <Button asChild size="lg" className="w-full sm:w-auto font-semibold">
                <Link to={startPath}>
                  Get Started Free
                  <Rocket className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white hover:border-white/30 font-semibold"
              >
                <Link to="/pricing">View Pricing</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <Footer />
    </div>
  );
};

export default Landing;
