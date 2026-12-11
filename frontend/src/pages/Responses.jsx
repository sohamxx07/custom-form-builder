import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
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
  ChevronLeft,
  ChevronRight,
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

const RESPONSES_PER_PAGE = 15;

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
  const [responsesPage, setResponsesPage] = useState(1);

  // Selected response for viewing in slide-over drawer
  const [selectedResponse, setSelectedResponse] = useState(null);
  useBodyScrollLock(Boolean(selectedResponse));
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
      setResponsesPage(1);
      fetchResponses();
    }
  }, [formId]);

  useEffect(() => {
    if (!selectedResponse) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedResponse(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedResponse]);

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

  const totalResponsePages = Math.max(1, Math.ceil(filteredResponses.length / RESPONSES_PER_PAGE));

  useEffect(() => {
    setResponsesPage(1);
  }, [searchTerm]);

  useEffect(() => {
    if (responsesPage > totalResponsePages) {
      setResponsesPage(totalResponsePages);
    }
  }, [responsesPage, totalResponsePages]);

  const paginatedResponses = useMemo(() => {
    const start = (responsesPage - 1) * RESPONSES_PER_PAGE;
    return filteredResponses.slice(start, start + RESPONSES_PER_PAGE);
  }, [filteredResponses, responsesPage]);

  const selectedResponseIndex = useMemo(() => {
    if (!selectedResponse) return -1;
    return filteredResponses.findIndex((r) => r.id === selectedResponse.id);
  }, [filteredResponses, selectedResponse]);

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
      return <span className="text-[#64748B]/60 italic text-xs">— (No answer)</span>;
    }

    if (field.type === 'pan') {
      const masked = maskPan(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 rounded-lg">
          <CreditCard className="w-3 h-3 mr-1 text-[#4F46E5] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'aadhaar') {
      const masked = maskAadhaar(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 rounded-lg">
          <Fingerprint className="w-3 h-3 mr-1 text-[#4F46E5] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'checkbox') {
      const items = Array.isArray(answer) ? answer : [answer];
      if (items.length === 0) {
        return <span className="text-[#64748B]/60 italic text-xs">— (No answer)</span>;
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
        <span className="inline-flex items-center text-xs text-[#0284C7] bg-[#0284C7]/10 border border-[#0284C7]/25 px-2.5 py-0.5 rounded-lg font-mono">
          <Calendar className="w-3 h-3 mr-1 text-[#0284C7] shrink-0" />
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
        return <span className="text-[#64748B]/60 italic text-xs">— (No answer)</span>;
      }

      if (fileMeta.isImage && fileMeta.url) {
        return (
          <div className="flex items-center space-x-2 py-0.5">
            <img
              src={fileMeta.url}
              alt={fileMeta.fileName}
              className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] bg-[#FFFFFF] shrink-0 shadow-xs"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#0F172A] truncate block max-w-[130px]">
                {fileMeta.fileName}
              </span>
              <span className="text-[10px] text-[#4F46E5] font-medium block leading-none">
                Image
              </span>
            </div>
          </div>
        );
      }

      return (
        <span className="inline-flex items-center text-xs text-[#0F172A] bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 rounded font-mono truncate max-w-[180px]">
          <FileText className="w-3 h-3 mr-1 text-[#64748B] shrink-0" />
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
          <div className="h-12 w-12 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
          <p className="text-sm font-semibold text-[#0F172A]">Loading responses...</p>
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
          <Card className="border-[#EF4444]/30 text-center p-6 bg-[#FFFFFF] shadow-card">
            <CardHeader>
              <div className="w-12 h-12 bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/25 rounded-full flex items-center justify-center mx-auto mb-2">
                <AlertCircle className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg text-[#0F172A]">
                {isAccessOrNotFound ? 'Form Not Found or Access Denied' : 'Error Loading Responses'}
              </CardTitle>
              <CardDescription className="text-[#EF4444] font-medium">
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
          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#64748B]"
        >
          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 min-w-0">
            <Link
              to="/forms"
              className="hover:text-[#4F46E5] flex items-center gap-1 font-semibold transition-colors duration-micro shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              My Forms
            </Link>
            <span className="shrink-0">/</span>
            <Link
              to={`/forms/${formId}/builder`}
              className="hover:text-[#4F46E5] font-medium truncate max-w-[150px] sm:max-w-xs transition-colors duration-micro"
              title={form?.title}
            >
              {form?.title}
            </Link>
            <span className="shrink-0">/</span>
            <span className="text-[#0F172A] font-bold shrink-0">Responses</span>
          </div>

          <Link
            to="/responses"
            className="text-xs font-semibold text-[#4F46E5] hover:text-[#0284C7] hover:underline shrink-0 transition-colors duration-micro"
          >
            All Forms Overview →
          </Link>
        </nav>

        {/* Editorial Header Strip */}
        <div className="pb-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A] truncate">
                {form?.title} — Responses
              </h1>
              <Badge variant={form?.status === 'published' ? 'success' : 'warning'} className="text-[11px]">
                {form?.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
              <Badge variant="cyan" className="text-[11px] tabular-nums">
                {totalCount} {totalCount === 1 ? 'Response' : 'Responses'}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Inspect, search, filter, and export all respondent submissions for this form.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <Link to="/forms">
              <Button variant="outline" size="sm" className="h-9 text-xs">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to My Forms</span>
              </Button>
            </Link>
            <Link to={`/forms/${formId}/builder`}>
              <Button variant="outline" size="sm" className="h-9 text-xs">
                <Sliders className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>Edit Form</span>
              </Button>
            </Link>
            <Link to={`/forms/${formId}/preview`}>
              <Button variant="outline" size="sm" className="h-9 text-xs">
                <Palette className="w-3.5 h-3.5 text-[#64748B]" />
                <span>Preview</span>
              </Button>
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

        {/* Tactile 4-Column Overview Metric Cards */}
        <div className="cf-enter-delay-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 flex items-center justify-between gap-3 group">
            <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" />
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                Total Submissions
              </p>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {totalCount}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Inbox className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 flex items-center justify-between gap-3 group">
            <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8]" />
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0EA5E9]" />
                Configured Fields
              </p>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {fields.length}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Layers className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 flex items-center justify-between gap-3 group">
            <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#10B981] to-[#34D399]" />
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                Publication Status
              </p>
              <div className="mt-1.5">
                {form?.status === 'published' ? (
                  <Badge variant="success" className="text-xs font-semibold">
                    Published
                  </Badge>
                ) : (
                  <Badge variant="warning" className="text-xs font-semibold">
                    Draft
                  </Badge>
                )}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#10B981] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <FileCheck2 className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 flex items-center justify-between gap-3 group">
            <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" />
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                Latest Response
              </p>
              <p className="text-sm font-bold text-[#0F172A] mt-1.5 truncate">
                {latestSubmission ? new Date(latestSubmission).toLocaleDateString() : 'None yet'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <CalendarDays className="w-4.5 h-4.5" />
            </div>
          </div>
        </div>

        {/* Responses Table Card or Empty State */}
        {totalCount === 0 ? (
          <Card className="border-dashed border-[#E2E8F0] shadow-card text-center py-10 px-6 bg-[#FFFFFF] rounded-2xl">
            <CardContent className="max-w-md mx-auto space-y-3.5 p-0">
              <div className="w-12 h-12 bg-[#4F46E5]/12 text-[#4F46E5] border border-[#4F46E5]/25 rounded-2xl flex items-center justify-center mx-auto">
                <Inbox className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">No Responses Yet</h3>
                <p className="text-sm text-[#64748B] mt-1 leading-relaxed">
                  This form has not received any submissions yet. Once respondents submit answers through your public link, their data will appear here in real time.
                </p>
              </div>

              {form?.status === 'published' && form?.slug ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                  <Button onClick={copyPublicLink} size="sm">
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5 text-[#10B981]" />
                        Link Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 mr-1.5" />
                        Copy Public Link
                      </>
                    )}
                  </Button>
                  <Button asChild variant="outline" size="sm" className="bg-[#FFFFFF]">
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
          <Card className="cf-enter-delay-2 cf-shadow-soft bg-white border-[#E2E8F0]">
            {/* Card Header with Search, Filter & Excel Export */}
            <CardHeader className="p-4 sm:p-5 border-b border-[#E2E8F0] bg-[#F8FAFC] rounded-t-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base font-bold text-[#0F172A]">
                      Submitted Answers ({filteredResponses.length} of {totalCount})
                    </CardTitle>
                    {searchTerm.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#E0E7FF] transition-colors cursor-pointer"
                      >
                        <span>Filter: &ldquo;{searchTerm.trim()}&rdquo;</span>
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <CardDescription className="text-xs text-[#64748B] mt-0.5">
                    Showing submissions ordered newest first · Sensitive IDs masked for security
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                    <Input
                      type="text"
                      placeholder="Search ID or submitted answers..."
                      aria-label="Search ID or submitted answers"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 pr-8 h-9 text-xs rounded-xl bg-white border-[#E2E8F0]"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(exportingScope) || totalCount === 0}
                        className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-[#FFFFFF] border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9] hover:text-[#4F46E5] hover:border-[#4F46E5]/40 shrink-0"
                        aria-label="Export responses to Excel"
                      >
                        {exportingScope ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#4F46E5]" />
                            <span>Exporting...</span>
                          </>
                        ) : (
                          <>
                            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#10B981]" />
                            <span>Export Excel (.xlsx)</span>
                            <ChevronDown className="w-3.5 h-3.5 ml-1.5 text-[#64748B]" />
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
                          <Download className="w-3.5 h-3.5 mr-2 text-[#0284C7] shrink-0" />
                          <span>Export Filtered ({filteredResponses.length})</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => handleExportExcel('all')}
                        disabled={Boolean(exportingScope) || totalCount === 0}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 mr-2 text-[#10B981] shrink-0" />
                        <span>Export All Responses ({totalCount})</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {form?.status === 'published' && form?.slug && (
                    <Button
                      onClick={copyPublicLink}
                      variant="outline"
                      size="sm"
                      className="shrink-0 h-9 bg-[#FFFFFF] border-[#E2E8F0]"
                      title="Copy Public Link"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 text-[#10B981]" />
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
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-2 text-xs font-medium text-[#10B981]"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                        <span>{exportSuccess}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportSuccess('')}
                        className="p-0.5 hover:bg-[#10B981]/20 rounded cursor-pointer"
                        aria-label="Dismiss export notice"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {exportError && (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2 text-xs font-medium text-[#EF4444]"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                        <span>{exportError}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportError('')}
                        className="p-0.5 hover:bg-[#EF4444]/20 rounded cursor-pointer"
                        aria-label="Dismiss export error"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </CardHeader>

            {/* Desktop & Tablet Responses Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <TableRow>
                    <TableHead className="w-20 text-[11px] font-bold uppercase tracking-wider text-[#64748B]"># ID</TableHead>
                    <TableHead className="w-44 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Submitted At</TableHead>
                    {fields.slice(0, 3).map((f) => (
                      <TableHead key={f.id} className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] max-w-xs truncate">
                        {f.label}
                      </TableHead>
                    ))}
                    <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider text-[#64748B] w-28">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedResponses.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={fields.slice(0, 3).length + 3}
                        className="text-center py-10 text-[#64748B] text-sm"
                      >
                        <div className="space-y-2">
                          <p>No submissions match your search &ldquo;{searchTerm}&rdquo;.</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSearchTerm('')}
                            className="h-8 text-xs"
                          >
                            Reset Search
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedResponses.map((resp) => {
                      const answers = resp.answers || {};
                      const isSelectedRow = selectedResponse?.id === resp.id;

                      return (
                        <TableRow
                          key={resp.id}
                          data-state={isSelectedRow ? 'selected' : undefined}
                          onClick={() => setSelectedResponse(resp)}
                          className={`cursor-pointer transition-colors duration-150 ${
                            isSelectedRow
                              ? 'bg-[#EEF2FF]/80 hover:bg-[#EEF2FF]'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <TableCell className="font-mono text-xs font-semibold text-[#0F172A]">
                            #{resp.id}
                          </TableCell>
                          <TableCell className="text-xs text-[#64748B] whitespace-nowrap">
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
                              variant={isSelectedRow ? 'secondary' : 'ghost'}
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedResponse(resp);
                              }}
                              className="text-[#4F46E5] hover:text-[#0F172A] hover:bg-[#EEF2FF] h-8 px-3 text-xs font-semibold"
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

            {/* Mobile Stacked Response Cards (< md) */}
            <div className="md:hidden p-4 space-y-3">
              {paginatedResponses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center space-y-2.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    No submissions match &ldquo;{searchTerm}&rdquo;.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchTerm('')}
                    className="h-8 text-xs"
                  >
                    Reset Search
                  </Button>
                </div>
              ) : (
                paginatedResponses.map((resp) => {
                  const answers = resp.answers || {};
                  const isSelectedRow = selectedResponse?.id === resp.id;
                  return (
                    <div
                      key={resp.id}
                      onClick={() => setSelectedResponse(resp)}
                      className={`cf-card-interactive rounded-xl border p-3.5 space-y-2.5 cursor-pointer ${
                        isSelectedRow
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/60'
                          : 'border-[#E2E8F0] bg-[#F8FAFC]/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#4F46E5]">
                          #{resp.id}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {new Date(resp.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {fields.slice(0, 2).map((f) => {
                        const val =
                          answers[f.id] !== undefined ? answers[f.id] : answers[String(f.id)];
                        return (
                          <div key={f.id} className="text-xs space-y-0.5">
                            <p className="text-[11px] font-medium text-[#64748B] truncate">{f.label}</p>
                            <div className="text-[#0F172A] truncate">{renderTableAnswerValue(f, val)}</div>
                          </div>
                        );
                      })}

                      <div className="pt-2 border-t border-[#E2E8F0] flex justify-end">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedResponse(resp);
                          }}
                          className="h-8 px-3 text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1.5" />
                          Inspect Details
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            {totalResponsePages > 1 && (
              <div className="px-4 sm:px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] rounded-b-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
                <span>
                  Showing{' '}
                  <strong className="text-[#0F172A]">
                    {(responsesPage - 1) * RESPONSES_PER_PAGE + 1}
                  </strong>
                  –
                  <strong className="text-[#0F172A]">
                    {Math.min(responsesPage * RESPONSES_PER_PAGE, filteredResponses.length)}
                  </strong>{' '}
                  of <strong className="text-[#0F172A]">{filteredResponses.length}</strong> responses
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={responsesPage <= 1}
                    onClick={() => setResponsesPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-2.5 text-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                    Prev
                  </Button>
                  <span className="px-2 font-mono text-xs font-semibold text-[#0F172A]">
                    {responsesPage} / {totalResponsePages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={responsesPage >= totalResponsePages}
                    onClick={() => setResponsesPage((p) => Math.min(totalResponsePages, p + 1))}
                    className="h-8 px-2.5 text-xs"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Individual Response Inspection Slide-Over Drawer */}
        {selectedResponse && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Submission #${selectedResponse.id}`}>
            <div
              className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-micro"
              onClick={() => setSelectedResponse(null)}
            />
            <div className="relative z-50 w-full max-w-xl bg-white border-l border-[#E2E8F0] shadow-2xl flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-200">
              <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0 bg-[#F8FAFC]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex h-7 px-2.5 items-center rounded-md bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] font-mono text-xs font-bold">
                      #{selectedResponse.id}
                    </span>
                    <h2 className="text-base font-bold text-[#0F172A] truncate">
                      Submission Details
                    </h2>
                    <Badge variant="success" className="text-[10px]">
                      Completed
                    </Badge>
                  </div>
                  <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0284C7]" />
                    Submitted on {new Date(selectedResponse.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {filteredResponses.length > 1 && selectedResponseIndex !== -1 && (
                    <div className="hidden sm:inline-flex items-center gap-1 mr-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={selectedResponseIndex <= 0}
                        onClick={() => setSelectedResponse(filteredResponses[selectedResponseIndex - 1])}
                        className="h-8 w-8 rounded-lg"
                        aria-label="Previous response"
                        title="Previous response"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={selectedResponseIndex >= filteredResponses.length - 1}
                        onClick={() => setSelectedResponse(filteredResponses[selectedResponseIndex + 1])}
                        className="h-8 w-8 rounded-lg"
                        aria-label="Next response"
                        title="Next response"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedResponse(null)}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer shrink-0"
                    aria-label="Close submission details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Answer List */}
              <div className="flex-1 min-h-0 overflow-y-auto cf-scrollbar divide-y divide-[#E2E8F0]">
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
                      className="px-6 py-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                        <span className="font-mono">Field {idx + 1}</span>
                        <Badge variant="secondary" className="text-[10px] uppercase font-mono px-2 py-0">
                          {field.type}
                        </Badge>
                      </div>

                      <h4 className="text-sm font-semibold text-[#0F172A]">
                        {field.label}
                      </h4>

                      <div className="bg-[#F8FAFC] rounded-lg p-3 border border-[#E2E8F0]">
                        {isAnswerEmpty ? (
                          <span className="text-[#64748B]/60 italic text-xs">— (No answer provided)</span>
                        ) : field.type === 'file' ? (
                          (() => {
                            const fileMeta = getFileMeta(answer);
                            if (!fileMeta) {
                              return <span className="text-[#64748B]/60 italic text-xs">— (No answer provided)</span>;
                            }

                            if (fileMeta.isImage) {
                              const hasError = imageErrors[field.id];
                              return (
                                <div className="space-y-3">
                                  {/* Full Image Preview Box */}
                                  <div className="relative group rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-2 overflow-hidden flex flex-col items-center justify-center min-h-[160px]">
                                    {hasError || !fileMeta.url ? (
                                      <div className="flex flex-col items-center justify-center py-8 text-[#64748B] text-xs">
                                        <ImageOff className="w-8 h-8 mb-2 text-[#64748B]" />
                                        <p className="font-semibold text-[#0F172A]">Image Preview Unavailable</p>
                                        <p className="text-[11px] text-[#64748B] mt-0.5">{fileMeta.fileName}</p>
                                      </div>
                                    ) : (
                                      <div className="relative group/img flex justify-center w-full">
                                        <img
                                          src={fileMeta.url}
                                          alt={fileMeta.fileName}
                                          className="max-h-72 w-auto object-contain rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] shadow-xs"
                                          onError={() =>
                                            setImageErrors((prev) => ({ ...prev, [field.id]: true }))
                                          }
                                        />
                                        <a
                                          href={fileMeta.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="absolute inset-0 bg-[#F8FAFC]/60 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg flex items-center justify-center text-[#0F172A] text-xs font-semibold gap-1.5 backdrop-blur-[2px]"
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
                                      <ImageIcon className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                                      <span className="font-mono text-[#0F172A] font-medium truncate">
                                        {fileMeta.fileName}
                                      </span>
                                      {fileMeta.size && (
                                        <span className="text-[#64748B] text-[11px]">
                                          ({(fileMeta.size / 1024).toFixed(1)} KB)
                                        </span>
                                      )}
                                    </div>
                                    {fileMeta.url && (
                                      <a
                                        href={fileMeta.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center font-bold text-xs text-[#4F46E5] hover:text-[#0284C7] hover:underline shrink-0"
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
                              <div className="flex items-center justify-between p-3.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl text-xs">
                                <div className="flex items-center space-x-2.5 truncate">
                                  <FileText className="w-5 h-5 text-[#0284C7] shrink-0" />
                                  <div className="truncate">
                                    <p className="font-semibold text-[#0F172A] truncate">{fileMeta.fileName}</p>
                                    {fileMeta.size && (
                                      <p className="text-[11px] text-[#64748B] mt-0.5">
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
                                    className="inline-flex items-center font-bold text-xs text-[#4F46E5] hover:text-[#0284C7] hover:underline shrink-0 ml-3"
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
                              <div className="flex items-center space-x-2 text-xs font-semibold text-[#0F172A] bg-[#0284C7]/10 border border-[#0284C7]/25 p-2.5 rounded-lg">
                                <Calendar className="w-4 h-4 text-[#0284C7] shrink-0" />
                                <span>{formattedDate}</span>
                                <span className="text-[#64748B] font-mono text-[11px] ml-2">
                                  ({String(answer)})
                                </span>
                              </div>
                            );
                          })()
                        ) : field.type === 'pan' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#0F172A]">
                              <CreditCard className="w-4 h-4 text-[#4F46E5]" />
                              <span>{maskPan(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-[#FFFFFF] text-[#4F46E5] border-[#4F46E5]/30 flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#4F46E5]" />
                              <span>Masked for Security</span>
                            </Badge>
                          </div>
                        ) : field.type === 'aadhaar' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#0F172A]">
                              <Fingerprint className="w-4 h-4 text-[#4F46E5]" />
                              <span>{maskAadhaar(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-[#FFFFFF] text-[#4F46E5] border-[#4F46E5]/30 flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#4F46E5]" />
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
                          <span className="text-[#0F172A] text-sm whitespace-pre-line leading-relaxed block">
                            {String(answer)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F1F5F9] flex items-center justify-between shrink-0">
                <span className="text-xs text-[#64748B] truncate max-w-xs">
                  Form: <strong className="text-[#0F172A]">{form?.title}</strong>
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
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
};

export default Responses;