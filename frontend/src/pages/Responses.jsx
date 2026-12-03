import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Inbox,
  Layers,
  Search,
  Copy,
  Check,
  ExternalLink,
  Eye,
  Sliders,
  Calendar,
  ArrowLeft,
  FileText,
  AlertCircle,
  Loader2,
  CalendarDays,
  FileCheck2,
  Share2,
  Image as ImageIcon,
  ImageOff,
  Palette,
  CreditCard,
  Fingerprint,
  Lock,
  ShieldCheck,
  FileSpreadsheet,
  Download,
  ChevronDown,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { exportFormResponsesExcel } from '../services/responseService';

const Responses = () => {
  const { formId } = useParams();
  const { toast } = useToast();

  const [form, setForm] = useState(null);
  const [fields, setFields] = useState([]);
  const [responses, setResponses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');

  // Selected response for viewing in modal
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [imageErrors, setImageErrors] = useState({});

  // Excel Export states
  const [exportingScope, setExportingScope] = useState(null); // null | 'all' | 'filtered'
  const [exportSuccess, setExportSuccess] = useState('');
  const [exportError, setExportError] = useState('');

  const fetchResponses = async () => {
    setLoading(true);
    setError('');
    setErrorStatus(null);

    try {
      const res = await api.get(`/forms/${formId}/responses`);
      const data = res.data.data;
      setForm(data.form);
      setFields(data.form?.fields || []);
      setResponses(data.responses || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      const status = err.response?.status || null;
      setErrorStatus(status);
      if (status === 404 || status === 403) {
        setError(
          err.response?.data?.message ||
            'This form does not exist or you do not have permission to view its responses.'
        );
      } else {
        setError(
          err.response?.data?.message || 'Failed to load responses for this form. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async (targetScope = 'all') => {
    if (exportingScope) return;
    if (totalCount === 0) {
      setExportError('There are no submitted responses to export yet.');
      return;
    }
    if (targetScope === 'filtered' && filteredResponses.length === 0) {
      setExportError('No responses match your current filter. Clear the filter or export all responses.');
      return;
    }

    setExportingScope(targetScope);
    setExportError('');
    setExportSuccess('');

    try {
      const { filename } = await exportFormResponsesExcel({
        formId,
        scope: targetScope,
        search: searchTerm,
        formTitle: form?.title,
      });
      setExportSuccess(`Exported "${filename}" successfully.`);
      toast.success(`Exported "${filename}" (.xlsx).`);
      setTimeout(() => setExportSuccess(''), 5000);
    } catch (err) {
      const status = err?.status || err?.response?.status;
      let errMsg = err?.message || 'Failed to export Excel workbook. Please try again.';
      if (status === 401) {
        errMsg = 'Your session has expired. Please sign in again to export responses.';
      } else if (status === 403 || status === 404) {
        errMsg = 'You do not have permission to export responses for this form.';
      }
      setExportError(errMsg);
      toast.error(errMsg);
    } finally {
      setExportingScope(null);
    }
  };

  useEffect(() => {
    if (formId) {
      setSelectedResponse(null);
      setSearchTerm('');
      fetchResponses();
    }
  }, [formId]);

  const copyPublicLink = () => {
    if (!form?.slug) return;
    const publicUrl = `${window.location.origin}/public/forms/${form.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(publicUrl).then(() => {
        setCopiedLink(true);
        toast.success('Public link copied to clipboard.');
        setTimeout(() => setCopiedLink(false), 2500);
      });
    }
  };

  // Helper to extract file metadata safely
  const getFileMeta = (val) => {
    if (!val) return null;
    if (typeof val === 'object') {
      const fileName = val.fileName || val.originalName || val.name || 'File';
      const ext = String(fileName).split('.').pop()?.toLowerCase();
      const isImage = Boolean(
        val.isImage ||
        val.mimetype?.toLowerCase().startsWith('image/') ||
        ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext)
      );
      const apiBase = import.meta.env.VITE_BACKEND_URL || '';
      const rawUrl = val.url || val.path || '';
      const url = rawUrl
        ? rawUrl.startsWith('http')
          ? rawUrl
          : `${apiBase}${rawUrl.startsWith('/') ? rawUrl : '/' + rawUrl}`
        : '';
      return {
        fileName,
        ext,
        isImage,
        url,
        size: val.size,
      };
    }

    if (typeof val === 'string') {
      const apiBase = import.meta.env.VITE_BACKEND_URL || '';
      const trimmed = val.trim();
      const ext = trimmed.split('.').pop()?.toLowerCase();
      const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext);
      let url = '';
      if (trimmed.startsWith('http')) {
        url = trimmed;
      } else if (trimmed.startsWith('/uploads/')) {
        url = `${apiBase}${trimmed}`;
      } else if (isImage) {
        url = `${apiBase}/uploads/${trimmed}`;
      }
      return {
        fileName: trimmed.split('/').pop(),
        ext,
        isImage,
        url,
        size: null,
      };
    }

    return null;
  };

  // Filter responses by search term (matching ID or any answer content)
  const filteredResponses = useMemo(() => {
    if (!searchTerm.trim()) return responses;
    const term = searchTerm.toLowerCase();

    return responses.filter((resp) => {
      if (String(resp.id).includes(term)) return true;
      const answers = resp.answers || {};
      return Object.values(answers).some((val) => {
        if (typeof val === 'string') return val.toLowerCase().includes(term);
        if (Array.isArray(val)) return val.some((v) => String(v).toLowerCase().includes(term));
        if (typeof val === 'number') return String(val).includes(term);
        if (typeof val === 'object' && val !== null) {
          return (val.fileName || val.originalName || '').toLowerCase().includes(term);
        }
        return false;
      });
    });
  }, [responses, searchTerm]);

  // Masking helpers for sensitive identity fields
  const maskPan = (val) => {
    if (!val) return '';
    const str = typeof val === 'object' && val?.masked ? val.masked : String(val).trim();
    if (str.includes('****')) return str;
    if (str.length === 10) {
      return `${str.slice(0, 5)}****${str.slice(9)}`;
    }
    return str.length > 5 ? `${str.slice(0, 5)}****${str.slice(-1)}` : '**********';
  };

  const maskAadhaar = (val) => {
    if (!val) return '';
    const str = typeof val === 'object' && val?.masked ? val.masked : String(val).trim();
    if (str.includes('XXXX')) return str;
    const digits = str.replace(/\s+/g, '');
    if (digits.length === 12) {
      return `XXXX XXXX ${digits.slice(8)}`;
    }
    return 'XXXX XXXX XXXX';
  };

  // Helper to format an answer for display in the table
  const renderTableAnswerValue = (field, answer) => {
    if (answer === undefined || answer === null || answer === '') {
      return <span className="text-muted-foreground/60 italic text-xs">— (No answer)</span>;
    }

    if (field.type === 'pan') {
      const masked = maskPan(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#172033] bg-[#F5F6FA] border border-[#E3E7F0] px-2.5 py-0.5 rounded-lg">
          <CreditCard className="w-3 h-3 mr-1 text-[#20B8C5] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'aadhaar') {
      const masked = maskAadhaar(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#172033] bg-[#F5F6FA] border border-[#E3E7F0] px-2.5 py-0.5 rounded-lg">
          <Fingerprint className="w-3 h-3 mr-1 text-[#20B8C5] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'checkbox') {
      const items = Array.isArray(answer) ? answer : [answer];
      if (items.length === 0) {
        return <span className="text-muted-foreground/60 italic text-xs">— (No answer)</span>;
      }
      return (
        <div className="flex flex-wrap gap-1">
          {items.map((item, idx) => (
            <Badge
              key={idx}
              variant="secondary"
              className="text-[11px] font-normal px-2 py-0"
            >
              {String(item)}
            </Badge>
          ))}
        </div>
      );
    }

    if (field.type === 'date') {
      const dateObj = new Date(answer);
      const formatted = !isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
        : String(answer);
      return (
        <span className="inline-flex items-center text-xs text-[#4B42B8] bg-[#EEEAFE] border border-[#DDD5FA] px-2.5 py-0.5 rounded-lg font-mono">
          <Calendar className="w-3 h-3 mr-1 text-[#635BDB] shrink-0" />
          <span>{formatted}</span>
        </span>
      );
    }

    if (field.type === 'select' || field.type === 'radio') {
      return (
        <Badge
          variant="outline"
          className="text-[11px] font-normal border-primary/20 bg-primary/5 text-primary px-2 py-0"
        >
          {String(answer)}
        </Badge>
      );
    }

    if (field.type === 'file') {
      const fileMeta = getFileMeta(answer);
      if (!fileMeta) {
        return <span className="text-muted-foreground/60 italic text-xs">— (No answer)</span>;
      }

      if (fileMeta.isImage && fileMeta.url) {
        return (
          <div className="flex items-center space-x-2 py-0.5">
            <img
              src={fileMeta.url}
              alt={fileMeta.fileName}
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-white shrink-0 shadow-xs"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-800 truncate block max-w-[130px]">
                {fileMeta.fileName}
              </span>
              <span className="text-[10px] text-indigo-600 font-medium block leading-none">
                Image
              </span>
            </div>
          </div>
        );
      }

      return (
        <span className="inline-flex items-center text-xs text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded font-mono truncate max-w-[180px]">
          <FileText className="w-3 h-3 mr-1 text-slate-500 shrink-0" />
          <span className="truncate">{fileMeta.fileName}</span>
        </span>
      );
    }

    return (
      <span className="text-foreground text-xs sm:text-sm whitespace-pre-line truncate max-w-xs block">
        {String(answer)}
      </span>
    );
  };

  // 1. Loading State
  if (loading) {
    return (
      <WorkspaceShell activeFormId={formId}>
        <div className="min-h-[65vh] flex flex-col justify-center items-center px-4">
          <div className="h-12 w-12 rounded-2xl bg-white border border-[#E3E7F0] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#635BDB]" />
          </div>
          <p className="text-sm font-semibold text-[#172033]">Loading responses...</p>
        </div>
      </WorkspaceShell>
    );
  }

  // 2. Error / Not Found / Access Denied State
  if (error) {
    const isAccessOrNotFound = errorStatus === 403 || errorStatus === 404;
    return (
      <WorkspaceShell activeFormId={formId}>
        <div className="max-w-xl mx-auto my-12 px-4">
          <Card className="border-rose-200 text-center p-6 bg-white shadow-card">
            <CardHeader>
              <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <AlertCircle className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg text-[#172033]">
                {isAccessOrNotFound ? 'Form Not Found or Access Denied' : 'Error Loading Responses'}
              </CardTitle>
              <CardDescription className="text-rose-600 font-medium">
                {error}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap justify-center gap-3">
              {!isAccessOrNotFound && (
                <Button onClick={fetchResponses} size="sm">
                  Retry
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <Link to="/forms">Back to My Forms</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/responses">Responses Overview</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </WorkspaceShell>
    );
  }

  const latestSubmission = responses.length > 0 ? responses[0].createdAt : null;

  return (
    <WorkspaceShell
      activeFormId={formId}
      activeFormTitle={form?.title}
      searchQuery={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search submitted answers or response ID..."
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#68738A]"
        >
          <div className="flex items-center flex-wrap gap-2 min-w-0">
            <Link
              to="/forms"
              className="hover:text-[#635BDB] flex items-center gap-1 font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              My Forms
            </Link>
            <span>/</span>
            <Link
              to={`/forms/${formId}/builder`}
              className="hover:text-[#635BDB] font-medium truncate max-w-xs transition"
            >
              {form?.title}
            </Link>
            <span>/</span>
            <span className="text-[#172033] font-bold">Responses</span>
          </div>

          <Link
            to="/responses"
            className="text-xs font-semibold text-[#635BDB] hover:text-[#4B42B8] hover:underline"
          >
            All Forms Overview →
          </Link>
        </nav>

        {/* Responses Header Card */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#14213D] px-6 py-5 sm:px-8 sm:py-6 text-white shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 h-52 w-52 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #635BDB 0%, transparent 70%)' }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/15 text-[#20B8C5] flex items-center justify-center shrink-0">
                <Inbox className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center flex-wrap gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {form?.title} — Responses
                  </h1>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      form?.status === 'published'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                        : 'bg-amber-400/20 text-amber-200 border-amber-300/30'
                    }`}
                  >
                    {form?.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#20B8C5]/20 text-[#20B8C5] border border-[#20B8C5]/30 tabular-nums">
                    {totalCount} {totalCount === 1 ? 'Response' : 'Responses'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  Inspect, search, filter, and export all respondent submissions for this form.
                </p>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 shrink-0">
              <Link to="/forms">
                <button
                  type="button"
                  className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-slate-200" />
                  <span>Back to My Forms</span>
                </button>
              </Link>
              <Link to={`/forms/${formId}/builder`}>
                <button
                  type="button"
                  className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#20B8C5]" />
                  <span>Edit Form</span>
                </button>
              </Link>
              <Link to={`/forms/${formId}/preview`}>
                <button
                  type="button"
                  className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-slate-200" />
                  <span>Preview</span>
                </button>
              </Link>
              {form?.status === 'published' && form?.slug && (
                <Button asChild size="sm" variant="cyan" className="h-9 text-xs">
                  <a
                    href={`/public/forms/${form.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Live Form</span>
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Overview Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all bg-white border-[#E3E7F0] border-l-4 border-l-[#635BDB]">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-[#68738A] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#635BDB]" />
                  Total Submissions
                </p>
                <h3 className="text-2xl font-black tracking-tight text-[#172033] mt-1 tabular-nums">
                  {totalCount}
                </h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] flex items-center justify-center border border-[#DDD5FA]">
                <Inbox className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all bg-white border-[#E3E7F0] border-l-4 border-l-[#20B8C5]">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-[#68738A] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#20B8C5]" />
                  Configured Fields
                </p>
                <h3 className="text-2xl font-black tracking-tight text-[#172033] mt-1 tabular-nums">
                  {fields.length}
                </h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E7F8FA] to-[#D1F2F5] text-[#117A84] flex items-center justify-center border border-[#B9ECEF]">
                <Layers className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all bg-white border-[#E3E7F0] border-l-4 border-l-emerald-500">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-[#68738A] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Publication Status
                </p>
                <div className="mt-1.5">
                  {form?.status === 'published' ? (
                    <Badge variant="success" className="text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5 animate-pulse" />
                      Published
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="text-xs font-semibold">
                      Draft
                    </Badge>
                  )}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <FileCheck2 className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all bg-white border-[#E3E7F0] border-l-4 border-l-[#14213D]">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-[#68738A] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#14213D]" />
                  Latest Response
                </p>
                <p className="text-sm font-bold text-[#172033] mt-1.5 truncate">
                  {latestSubmission ? new Date(latestSubmission).toLocaleDateString() : 'None yet'}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#F5F6FA] text-[#14213D] flex items-center justify-center border border-[#E3E7F0]">
                <CalendarDays className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Responses Table Card or Empty State */}
        {totalCount === 0 ? (
          <Card className="border-dashed border-[#E3E7F0] shadow-card text-center py-12 px-6 bg-white">
            <CardContent className="max-w-md mx-auto space-y-4">
              <div className="w-14 h-14 bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA] rounded-2xl flex items-center justify-center mx-auto">
                <Inbox className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#172033]">No Responses Yet</h3>
                <p className="text-sm text-[#68738A] mt-1 leading-relaxed">
                  This form has not received any submissions yet. Once respondents submit answers through your public link, their data will appear here in real time.
                </p>
              </div>

              {form?.status === 'published' && form?.slug ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                  <Button onClick={copyPublicLink} size="sm">
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5 text-emerald-300" />
                        Link Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 mr-1.5" />
                        Copy Public Link
                      </>
                    )}
                  </Button>
                  <Button asChild variant="outline" size="sm" className="bg-white">
                    <a
                      href={`/public/forms/${form.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Open Live Form
                    </a>
                  </Button>
                </div>
              ) : (
                <Button asChild size="sm">
                  <Link to={`/forms/${formId}/builder`}>
                    Go to Form Builder to Publish
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-card bg-white border-[#E3E7F0]">
            {/* Card Header with Search, Filter & Excel Export */}
            <CardHeader className="p-4 sm:p-5 border-b border-[#E3E7F0] bg-[#F5F6FA] rounded-t-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-[#172033]">
                    Submitted Answers ({filteredResponses.length} of {totalCount})
                  </CardTitle>
                  <CardDescription className="text-xs text-[#68738A]">
                    Showing submissions ordered newest first · Sensitive IDs masked for security
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#68738A]" />
                    <Input
                      type="search"
                      placeholder="Search submissions..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9 text-xs rounded-xl bg-white"
                    />
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(exportingScope) || totalCount === 0}
                        className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-white border-[#E3E7F0] text-[#172033] hover:bg-[#EEEAFE] hover:text-[#4B42B8] hover:border-[#DDD5FA] shrink-0"
                        aria-label="Export responses to Excel"
                      >
                        {exportingScope ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#635BDB]" />
                            <span>Exporting...</span>
                          </>
                        ) : (
                          <>
                            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                            <span>Export Excel (.xlsx)</span>
                            <ChevronDown className="w-3.5 h-3.5 ml-1.5 text-[#68738A]" />
                          </>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="right" className="w-60">
                      {searchTerm.trim() && (
                        <DropdownMenuItem
                          onClick={() => handleExportExcel('filtered')}
                          disabled={Boolean(exportingScope) || filteredResponses.length === 0}
                          className={
                            filteredResponses.length === 0
                              ? 'opacity-50 pointer-events-none'
                              : ''
                          }
                        >
                          <Download className="w-3.5 h-3.5 mr-2 text-[#635BDB] shrink-0" />
                          <span>Export Filtered ({filteredResponses.length})</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => handleExportExcel('all')}
                        disabled={Boolean(exportingScope) || totalCount === 0}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 mr-2 text-[#16A36A] shrink-0" />
                        <span>Export All Responses ({totalCount})</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {form?.status === 'published' && form?.slug && (
                    <Button
                      onClick={copyPublicLink}
                      variant="outline"
                      size="sm"
                      className="shrink-0 h-9 bg-white"
                      title="Copy Public Link"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 text-[#16A34A]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {(exportSuccess || exportError) && (
                <div className="mt-3">
                  {exportSuccess && (
                    <div
                      role="status"
                      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
                        <span>{exportSuccess}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportSuccess('')}
                        className="p-0.5 hover:bg-emerald-100 rounded cursor-pointer"
                        aria-label="Dismiss export notice"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {exportError && (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{exportError}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportError('')}
                        className="p-0.5 hover:bg-rose-100 rounded cursor-pointer"
                        aria-label="Dismiss export error"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </CardHeader>

            {/* Responses Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-[#F5F6FA] border-b border-[#E3E7F0]">
                  <TableRow>
                    <TableHead className="w-20 text-[11px] font-bold uppercase tracking-wider text-[#68738A]"># ID</TableHead>
                    <TableHead className="w-44 text-[11px] font-bold uppercase tracking-wider text-[#68738A]">Submitted At</TableHead>
                    {fields.slice(0, 3).map((f) => (
                      <TableHead key={f.id} className="text-[11px] font-bold uppercase tracking-wider text-[#68738A] max-w-xs truncate">
                        {f.label}
                      </TableHead>
                    ))}
                    <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider text-[#68738A] w-28">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResponses.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={fields.slice(0, 3).length + 3}
                        className="text-center py-8 text-muted-foreground text-sm"
                      >
                        No submissions match your search "{searchTerm}".
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredResponses.map((resp) => {
                      const answers = resp.answers || {};

                      return (
                        <TableRow
                          key={resp.id}
                          onClick={() => setSelectedResponse(resp)}
                          className="cursor-pointer hover:bg-slate-50/80 transition"
                        >
                          <TableCell className="font-mono text-xs font-semibold text-slate-900">
                            #{resp.id}
                          </TableCell>
                          <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                            {new Date(resp.createdAt).toLocaleString()}
                          </TableCell>

                          {/* First 3 fields preview */}
                          {fields.slice(0, 3).map((f) => {
                            const val =
                              answers[f.id] !== undefined ? answers[f.id] : answers[String(f.id)];
                            return (
                              <TableCell key={f.id} className="max-w-xs truncate py-3">
                                {renderTableAnswerValue(f, val)}
                              </TableCell>
                            );
                          })}

                          <TableCell className="text-right py-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedResponse(resp);
                              }}
                              className="text-[#635BDB] hover:text-[#4B42B8] hover:bg-[#EEEAFE] h-9 px-3 text-xs font-semibold"
                            >
                              <Eye className="w-3.5 h-3.5 mr-1.5" />
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}

        {/* Individual Response Inspection Dialog */}
        <Dialog open={!!selectedResponse} onOpenChange={(open) => !open && setSelectedResponse(null)}>
          {selectedResponse && (
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto cf-scrollbar bg-white rounded-2xl">
              <DialogHeader className="border-b border-[#E3E7F0] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 px-2.5 items-center rounded-lg bg-[#14213D] text-white font-mono text-xs font-bold">
                      #{selectedResponse.id}
                    </span>
                    <DialogTitle className="text-lg font-bold text-[#172033]">
                      Submission Details
                    </DialogTitle>
                  </div>
                  <Badge variant="success" className="text-xs font-semibold">
                    Completed Submission
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-[#68738A] flex items-center gap-1.5 mt-2">
                  <Calendar className="w-3.5 h-3.5 text-[#635BDB]" />
                  Submitted on {new Date(selectedResponse.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              {/* Answer List */}
              <div className="space-y-4 py-4">
                {fields.map((field, idx) => {
                  const answer =
                    selectedResponse.answers?.[field.id] !== undefined
                      ? selectedResponse.answers[field.id]
                      : selectedResponse.answers?.[String(field.id)];

                  const isAnswerEmpty =
                    answer === undefined ||
                    answer === null ||
                    answer === '' ||
                    (Array.isArray(answer) && answer.length === 0);

                  return (
                    <div
                      key={field.id}
                      className="p-4 rounded-xl border border-[#E3E7F0] border-l-[3px] border-l-[#635BDB] bg-[#F5F6FA]/80 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs text-[#68738A]">
                        <span className="font-mono font-medium">Field {idx + 1}</span>
                        <Badge variant="secondary" className="text-[10px] uppercase font-mono px-2 py-0">
                          {field.type}
                        </Badge>
                      </div>

                      <h4 className="text-sm font-bold text-[#172033]">
                        {field.label}
                      </h4>

                      <div className="bg-white rounded-xl p-3.5 border border-[#E3E7F0]">
                        {isAnswerEmpty ? (
                          <span className="text-muted-foreground/60 italic text-xs">— (No answer provided)</span>
                        ) : field.type === 'file' ? (
                          (() => {
                            const fileMeta = getFileMeta(answer);
                            if (!fileMeta) {
                              return <span className="text-muted-foreground/60 italic text-xs">— (No answer provided)</span>;
                            }

                            if (fileMeta.isImage) {
                              const hasError = imageErrors[field.id];
                              return (
                                <div className="space-y-3">
                                  {/* Full Image Preview Box */}
                                  <div className="relative group rounded-xl border border-slate-200 bg-slate-50 p-2 overflow-hidden flex flex-col items-center justify-center min-h-[160px]">
                                    {hasError || !fileMeta.url ? (
                                      <div className="flex flex-col items-center justify-center py-8 text-slate-400 text-xs">
                                        <ImageOff className="w-8 h-8 mb-2 text-slate-400" />
                                        <p className="font-semibold text-slate-600">Image Preview Unavailable</p>
                                        <p className="text-[11px] text-slate-400 mt-0.5">{fileMeta.fileName}</p>
                                      </div>
                                    ) : (
                                      <div className="relative group/img flex justify-center w-full">
                                        <img
                                          src={fileMeta.url}
                                          alt={fileMeta.fileName}
                                          className="max-h-72 w-auto object-contain rounded-lg border border-slate-200/80 bg-white shadow-xs"
                                          onError={() =>
                                            setImageErrors((prev) => ({ ...prev, [field.id]: true }))
                                          }
                                        />
                                        <a
                                          href={fileMeta.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg flex items-center justify-center text-white text-xs font-semibold gap-1.5 backdrop-blur-[2px]"
                                        >
                                          <ExternalLink className="w-4 h-4" />
                                          <span>Open Full Size Image</span>
                                        </a>
                                      </div>
                                    )}
                                  </div>

                                  {/* Meta & External Link Bar */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                                    <div className="flex items-center space-x-1.5 truncate">
                                      <ImageIcon className="w-3.5 h-3.5 text-[#635BDB] shrink-0" />
                                      <span className="font-mono text-[#172033] font-medium truncate">
                                        {fileMeta.fileName}
                                      </span>
                                      {fileMeta.size && (
                                        <span className="text-[#68738A] text-[11px]">
                                          ({(fileMeta.size / 1024).toFixed(1)} KB)
                                        </span>
                                      )}
                                    </div>
                                    {fileMeta.url && (
                                      <a
                                        href={fileMeta.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center font-bold text-xs text-[#635BDB] hover:text-[#4B42B8] hover:underline shrink-0"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5 mr-1" />
                                        View Full Image ↗
                                      </a>
                                    )}
                                  </div>
                                </div>
                              );
                            }

                            // Non-image file attachment
                            return (
                              <div className="flex items-center justify-between p-3.5 bg-[#F5F6FA] border border-[#E3E7F0] rounded-xl text-xs">
                                <div className="flex items-center space-x-2.5 truncate">
                                  <FileText className="w-5 h-5 text-[#635BDB] shrink-0" />
                                  <div className="truncate">
                                    <p className="font-semibold text-[#172033] truncate">{fileMeta.fileName}</p>
                                    {fileMeta.size && (
                                      <p className="text-[11px] text-[#68738A] mt-0.5">
                                        {(fileMeta.size / 1024).toFixed(1)} KB
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {fileMeta.url && (
                                  <a
                                    href={fileMeta.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center font-bold text-xs text-[#635BDB] hover:text-[#4B42B8] hover:underline shrink-0 ml-3"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                                    Open Document
                                  </a>
                                )}
                              </div>
                            );
                          })()
                        ) : field.type === 'date' ? (
                          (() => {
                            const dateObj = new Date(answer);
                            const formattedDate = !isNaN(dateObj.getTime())
                              ? dateObj.toLocaleDateString(undefined, {
                                  weekday: 'long',
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })
                              : String(answer);

                            return (
                              <div className="flex items-center space-x-2 text-xs font-semibold text-[#172033] bg-[#EEEAFE] border border-[#DDD5FA] p-2.5 rounded-lg">
                                <Calendar className="w-4 h-4 text-[#635BDB] shrink-0" />
                                <span>{formattedDate}</span>
                                <span className="text-[#68738A] font-mono text-[11px] ml-2">
                                  ({String(answer)})
                                </span>
                              </div>
                            );
                          })()
                        ) : field.type === 'pan' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F5F6FA] border border-[#E3E7F0] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#172033]">
                              <CreditCard className="w-4 h-4 text-[#20B8C5]" />
                              <span>{maskPan(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-white text-[#117A84] border-[#B9ECEF] flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#20B8C5]" />
                              <span>Masked for Security</span>
                            </Badge>
                          </div>
                        ) : field.type === 'aadhaar' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F5F6FA] border border-[#E3E7F0] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#172033]">
                              <Fingerprint className="w-4 h-4 text-[#20B8C5]" />
                              <span>{maskAadhaar(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-white text-[#117A84] border-[#B9ECEF] flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#20B8C5]" />
                              <span>Masked for Security</span>
                            </Badge>
                          </div>
                        ) : field.type === 'checkbox' ? (
                          <div className="flex flex-wrap gap-1.5">
                            {(Array.isArray(answer) ? answer : [answer]).map((item, i) => (
                              <Badge key={i} variant="secondary" className="text-xs px-2.5 py-0.5">
                                {String(item)}
                              </Badge>
                            ))}
                          </div>
                        ) : field.type === 'select' || field.type === 'radio' ? (
                          <Badge variant="brand" className="text-xs font-semibold px-2.5 py-0.5">
                            {String(answer)}
                          </Badge>
                        ) : (
                          <span className="text-[#172033] text-sm whitespace-pre-line leading-relaxed block">
                            {String(answer)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#E3E7F0] pt-4 flex items-center justify-between">
                <span className="text-xs text-[#68738A] truncate max-w-xs">
                  Form: <strong className="text-[#172033]">{form?.title}</strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedResponse(null)}
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                  Back to Responses
                </Button>
              </div>
            </DialogContent>
          )}
        </Dialog>
      </div>
    </WorkspaceShell>
  );
};

export default Responses;