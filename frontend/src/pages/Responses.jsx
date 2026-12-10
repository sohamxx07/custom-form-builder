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
      return <span className="text-[#68665F]/60 italic text-xs">— (No answer)</span>;
    }

    if (field.type === 'pan') {
      const masked = maskPan(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#292720] bg-[#F7F5F0] border border-[#E7E3DA] px-2.5 py-0.5 rounded-lg">
          <CreditCard className="w-3 h-3 mr-1 text-[#D97757] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'aadhaar') {
      const masked = maskAadhaar(answer);
      return (
        <span className="inline-flex items-center text-xs font-mono font-medium text-[#292720] bg-[#F7F5F0] border border-[#E7E3DA] px-2.5 py-0.5 rounded-lg">
          <Fingerprint className="w-3 h-3 mr-1 text-[#D97757] shrink-0" />
          <span>{masked}</span>
        </span>
      );
    }

    if (field.type === 'checkbox') {
      const items = Array.isArray(answer) ? answer : [answer];
      if (items.length === 0) {
        return <span className="text-[#68665F]/60 italic text-xs">— (No answer)</span>;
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
        <span className="inline-flex items-center text-xs text-[#4D766B] bg-[#4D766B]/10 border border-[#4D766B]/25 px-2.5 py-0.5 rounded-lg font-mono">
          <Calendar className="w-3 h-3 mr-1 text-[#4D766B] shrink-0" />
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
        return <span className="text-[#68665F]/60 italic text-xs">— (No answer)</span>;
      }

      if (fileMeta.isImage && fileMeta.url) {
        return (
          <div className="flex items-center space-x-2 py-0.5">
            <img
              src={fileMeta.url}
              alt={fileMeta.fileName}
              className="w-8 h-8 rounded-lg object-cover border border-[#E7E3DA] bg-[#FFFFFF] shrink-0 shadow-xs"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#292720] truncate block max-w-[130px]">
                {fileMeta.fileName}
              </span>
              <span className="text-[10px] text-[#D97757] font-medium block leading-none">
                Image
              </span>
            </div>
          </div>
        );
      }

      return (
        <span className="inline-flex items-center text-xs text-[#292720] bg-[#F1EFE9] border border-[#E7E3DA] px-2 py-0.5 rounded font-mono truncate max-w-[180px]">
          <FileText className="w-3 h-3 mr-1 text-[#68665F] shrink-0" />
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
          <div className="h-12 w-12 rounded-2xl bg-[#FFFFFF] border border-[#E7E3DA] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#D97757]" />
          </div>
          <p className="text-sm font-semibold text-[#292720]">Loading responses...</p>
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
          <Card className="border-[#C45C55]/30 text-center p-6 bg-[#FFFFFF] shadow-card">
            <CardHeader>
              <div className="w-12 h-12 bg-[#C45C55]/15 text-[#C45C55] border border-[#C45C55]/25 rounded-full flex items-center justify-center mx-auto mb-2">
                <AlertCircle className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg text-[#292720]">
                {isAccessOrNotFound ? 'Form Not Found or Access Denied' : 'Error Loading Responses'}
              </CardTitle>
              <CardDescription className="text-[#C45C55] font-medium">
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
          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#68665F]"
        >
          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 min-w-0">
            <Link
              to="/forms"
              className="hover:text-[#D97757] flex items-center gap-1 font-semibold transition-colors duration-micro shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              My Forms
            </Link>
            <span className="shrink-0">/</span>
            <Link
              to={`/forms/${formId}/builder`}
              className="hover:text-[#D97757] font-medium truncate max-w-[150px] sm:max-w-xs transition-colors duration-micro"
              title={form?.title}
            >
              {form?.title}
            </Link>
            <span className="shrink-0">/</span>
            <span className="text-[#292720] font-bold shrink-0">Responses</span>
          </div>

          <Link
            to="/responses"
            className="text-xs font-semibold text-[#D97757] hover:text-[#4D766B] hover:underline shrink-0 transition-colors duration-micro"
          >
            All Forms Overview →
          </Link>
        </nav>

        {/* Editorial Header Strip */}
        <div className="pb-5 border-b border-[#E7E3DA] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#292720] truncate">
                {form?.title} — Responses
              </h1>
              <Badge variant={form?.status === 'published' ? 'success' : 'warning'} className="text-[11px]">
                {form?.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
              <Badge variant="cyan" className="text-[11px] tabular-nums">
                {totalCount} {totalCount === 1 ? 'Response' : 'Responses'}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#68665F]">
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
                <Sliders className="w-3.5 h-3.5 text-[#4D766B]" />
                <span>Edit Form</span>
              </Button>
            </Link>
            <Link to={`/forms/${formId}/preview`}>
              <Button variant="outline" size="sm" className="h-9 text-xs">
                <Palette className="w-3.5 h-3.5 text-[#68665F]" />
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

        {/* Unified 4-Column Overview Metric Bar */}
        <div className="bg-[#FFFFFF] rounded-xl border border-[#E7E3DA] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]">
          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#68665F] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97757]" />
                Total Submissions
              </p>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#292720] mt-1 tabular-nums">
                {totalCount}
              </h3>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#D97757]/12 border border-[#D97757]/25 text-[#D97757] flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#68665F] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4D766B]" />
                Configured Fields
              </p>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#292720] mt-1 tabular-nums">
                {fields.length}
              </h3>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#4D766B]/12 border border-[#4D766B]/25 text-[#4D766B] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#68665F] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#368467]" />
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
            <div className="w-9 h-9 rounded-lg bg-[#368467]/12 border border-[#368467]/25 text-[#368467] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#68665F] uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B98137]" />
                Latest Response
              </p>
              <p className="text-sm font-bold text-[#292720] mt-1.5 truncate">
                {latestSubmission ? new Date(latestSubmission).toLocaleDateString() : 'None yet'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#F1EFE9] border border-[#E7E3DA] text-[#292720] flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Responses Table Card or Empty State */}
        {totalCount === 0 ? (
          <Card className="border-dashed border-[#E7E3DA] shadow-card text-center py-10 px-6 bg-[#FFFFFF] rounded-2xl">
            <CardContent className="max-w-md mx-auto space-y-3.5 p-0">
              <div className="w-12 h-12 bg-[#D97757]/12 text-[#D97757] border border-[#D97757]/25 rounded-2xl flex items-center justify-center mx-auto">
                <Inbox className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#292720]">No Responses Yet</h3>
                <p className="text-sm text-[#68665F] mt-1 leading-relaxed">
                  This form has not received any submissions yet. Once respondents submit answers through your public link, their data will appear here in real time.
                </p>
              </div>

              {form?.status === 'published' && form?.slug ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                  <Button onClick={copyPublicLink} size="sm">
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5 text-[#368467]" />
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
          <Card className="shadow-card bg-[#FFFFFF] border-[#E7E3DA]">
            {/* Card Header with Search, Filter & Excel Export */}
            <CardHeader className="p-4 sm:p-5 border-b border-[#E7E3DA] bg-[#F1EFE9] rounded-t-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-[#292720]">
                    Submitted Answers ({filteredResponses.length} of {totalCount})
                  </CardTitle>
                  <CardDescription className="text-xs text-[#68665F]">
                    Showing submissions ordered newest first · Sensitive IDs masked for security
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#68665F]" />
                    <Input
                      type="search"
                      placeholder="Search submissions..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9 text-xs rounded-xl bg-[#F7F5F0] border-[#E7E3DA]"
                    />
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(exportingScope) || totalCount === 0}
                        className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-[#FFFFFF] border-[#E7E3DA] text-[#292720] hover:bg-[#F1EFE9] hover:text-[#D97757] hover:border-[#D97757]/40 shrink-0"
                        aria-label="Export responses to Excel"
                      >
                        {exportingScope ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#D97757]" />
                            <span>Exporting...</span>
                          </>
                        ) : (
                          <>
                            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#368467]" />
                            <span>Export Excel (.xlsx)</span>
                            <ChevronDown className="w-3.5 h-3.5 ml-1.5 text-[#68665F]" />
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
                          <Download className="w-3.5 h-3.5 mr-2 text-[#4D766B] shrink-0" />
                          <span>Export Filtered ({filteredResponses.length})</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => handleExportExcel('all')}
                        disabled={Boolean(exportingScope) || totalCount === 0}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 mr-2 text-[#368467] shrink-0" />
                        <span>Export All Responses ({totalCount})</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {form?.status === 'published' && form?.slug && (
                    <Button
                      onClick={copyPublicLink}
                      variant="outline"
                      size="sm"
                      className="shrink-0 h-9 bg-[#FFFFFF] border-[#E7E3DA]"
                      title="Copy Public Link"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 text-[#368467]" />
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
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#368467]/30 bg-[#368467]/10 px-3.5 py-2 text-xs font-medium text-[#368467]"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#368467] shrink-0" />
                        <span>{exportSuccess}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportSuccess('')}
                        className="p-0.5 hover:bg-[#368467]/20 rounded cursor-pointer"
                        aria-label="Dismiss export notice"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {exportError && (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#C45C55]/30 bg-[#C45C55]/10 px-3.5 py-2 text-xs font-medium text-[#C45C55]"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-[#C45C55] shrink-0" />
                        <span>{exportError}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExportError('')}
                        className="p-0.5 hover:bg-[#C45C55]/20 rounded cursor-pointer"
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
                <TableHeader className="bg-[#F1EFE9] border-b border-[#E7E3DA]">
                  <TableRow>
                    <TableHead className="w-20 text-[11px] font-bold uppercase tracking-wider text-[#68665F]"># ID</TableHead>
                    <TableHead className="w-44 text-[11px] font-bold uppercase tracking-wider text-[#68665F]">Submitted At</TableHead>
                    {fields.slice(0, 3).map((f) => (
                      <TableHead key={f.id} className="text-[11px] font-bold uppercase tracking-wider text-[#68665F] max-w-xs truncate">
                        {f.label}
                      </TableHead>
                    ))}
                    <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider text-[#68665F] w-28">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResponses.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={fields.slice(0, 3).length + 3}
                        className="text-center py-8 text-[#68665F] text-sm"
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
                          className="cursor-pointer hover:bg-[#F1EFE9]/80 transition-colors duration-micro"
                        >
                          <TableCell className="font-mono text-xs font-semibold text-[#292720]">
                            #{resp.id}
                          </TableCell>
                          <TableCell className="text-xs text-[#68665F] whitespace-nowrap">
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
                              className="text-[#D97757] hover:text-[#292720] hover:bg-[#F1EFE9] h-9 px-3 text-xs font-semibold"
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

        {/* Individual Response Inspection Slide-Over Drawer */}
        {selectedResponse && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Submission #${selectedResponse.id}`}>
            <div
              className="fixed inset-0 bg-[#F7F5F0]/70 backdrop-blur-xs transition-opacity"
              onClick={() => setSelectedResponse(null)}
            />
            <div className="relative z-50 w-full max-w-xl bg-[#FFFFFF] border-l border-[#E7E3DA] shadow-2xl flex flex-col h-full">
              <div className="px-6 py-4 border-b border-[#E7E3DA] flex items-center justify-between gap-3 shrink-0 bg-[#F1EFE9]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 px-2.5 items-center rounded-md bg-[#F1EFE9] border border-[#E7E3DA] text-[#D97757] font-mono text-xs font-bold">
                      #{selectedResponse.id}
                    </span>
                    <h2 className="text-base font-bold text-[#292720] truncate">
                      Submission Details
                    </h2>
                    <Badge variant="success" className="text-[10px]">
                      Completed
                    </Badge>
                  </div>
                  <p className="text-xs text-[#68665F] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#4D766B]" />
                    Submitted on {new Date(selectedResponse.createdAt).toLocaleString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedResponse(null)}
                  className="p-2 rounded-lg text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9] transition-colors cursor-pointer shrink-0"
                  aria-label="Close submission details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Answer List */}
              <div className="flex-1 min-h-0 overflow-y-auto cf-scrollbar divide-y divide-[#E7E3DA]">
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
                      <div className="flex items-center justify-between text-[11px] text-[#68665F]">
                        <span className="font-mono">Field {idx + 1}</span>
                        <Badge variant="secondary" className="text-[10px] uppercase font-mono px-2 py-0">
                          {field.type}
                        </Badge>
                      </div>

                      <h4 className="text-sm font-semibold text-[#292720]">
                        {field.label}
                      </h4>

                      <div className="bg-[#F7F5F0] rounded-lg p-3 border border-[#E7E3DA]">
                        {isAnswerEmpty ? (
                          <span className="text-[#68665F]/60 italic text-xs">— (No answer provided)</span>
                        ) : field.type === 'file' ? (
                          (() => {
                            const fileMeta = getFileMeta(answer);
                            if (!fileMeta) {
                              return <span className="text-[#68665F]/60 italic text-xs">— (No answer provided)</span>;
                            }

                            if (fileMeta.isImage) {
                              const hasError = imageErrors[field.id];
                              return (
                                <div className="space-y-3">
                                  {/* Full Image Preview Box */}
                                  <div className="relative group rounded-xl border border-[#E7E3DA] bg-[#F1EFE9] p-2 overflow-hidden flex flex-col items-center justify-center min-h-[160px]">
                                    {hasError || !fileMeta.url ? (
                                      <div className="flex flex-col items-center justify-center py-8 text-[#68665F] text-xs">
                                        <ImageOff className="w-8 h-8 mb-2 text-[#68665F]" />
                                        <p className="font-semibold text-[#292720]">Image Preview Unavailable</p>
                                        <p className="text-[11px] text-[#68665F] mt-0.5">{fileMeta.fileName}</p>
                                      </div>
                                    ) : (
                                      <div className="relative group/img flex justify-center w-full">
                                        <img
                                          src={fileMeta.url}
                                          alt={fileMeta.fileName}
                                          className="max-h-72 w-auto object-contain rounded-lg border border-[#E7E3DA] bg-[#FFFFFF] shadow-xs"
                                          onError={() =>
                                            setImageErrors((prev) => ({ ...prev, [field.id]: true }))
                                          }
                                        />
                                        <a
                                          href={fileMeta.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="absolute inset-0 bg-[#F7F5F0]/60 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg flex items-center justify-center text-[#292720] text-xs font-semibold gap-1.5 backdrop-blur-[2px]"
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
                                      <ImageIcon className="w-3.5 h-3.5 text-[#4D766B] shrink-0" />
                                      <span className="font-mono text-[#292720] font-medium truncate">
                                        {fileMeta.fileName}
                                      </span>
                                      {fileMeta.size && (
                                        <span className="text-[#68665F] text-[11px]">
                                          ({(fileMeta.size / 1024).toFixed(1)} KB)
                                        </span>
                                      )}
                                    </div>
                                    {fileMeta.url && (
                                      <a
                                        href={fileMeta.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center font-bold text-xs text-[#D97757] hover:text-[#4D766B] hover:underline shrink-0"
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
                              <div className="flex items-center justify-between p-3.5 bg-[#F1EFE9] border border-[#E7E3DA] rounded-xl text-xs">
                                <div className="flex items-center space-x-2.5 truncate">
                                  <FileText className="w-5 h-5 text-[#4D766B] shrink-0" />
                                  <div className="truncate">
                                    <p className="font-semibold text-[#292720] truncate">{fileMeta.fileName}</p>
                                    {fileMeta.size && (
                                      <p className="text-[11px] text-[#68665F] mt-0.5">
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
                                    className="inline-flex items-center font-bold text-xs text-[#D97757] hover:text-[#4D766B] hover:underline shrink-0 ml-3"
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
                              <div className="flex items-center space-x-2 text-xs font-semibold text-[#292720] bg-[#4D766B]/10 border border-[#4D766B]/25 p-2.5 rounded-lg">
                                <Calendar className="w-4 h-4 text-[#4D766B] shrink-0" />
                                <span>{formattedDate}</span>
                                <span className="text-[#68665F] font-mono text-[11px] ml-2">
                                  ({String(answer)})
                                </span>
                              </div>
                            );
                          })()
                        ) : field.type === 'pan' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F1EFE9] border border-[#E7E3DA] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#292720]">
                              <CreditCard className="w-4 h-4 text-[#D97757]" />
                              <span>{maskPan(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-[#FFFFFF] text-[#D97757] border-[#D97757]/30 flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#D97757]" />
                              <span>Masked for Security</span>
                            </Badge>
                          </div>
                        ) : field.type === 'aadhaar' ? (
                          <div className="flex items-center justify-between p-3 bg-[#F1EFE9] border border-[#E7E3DA] rounded-xl">
                            <div className="flex items-center space-x-2.5 font-mono text-sm font-bold text-[#292720]">
                              <Fingerprint className="w-4 h-4 text-[#D97757]" />
                              <span>{maskAadhaar(answer)}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-[#FFFFFF] text-[#D97757] border-[#D97757]/30 flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3 text-[#D97757]" />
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
                          <span className="text-[#292720] text-sm whitespace-pre-line leading-relaxed block">
                            {String(answer)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-[#E7E3DA] bg-[#F1EFE9] flex items-center justify-between shrink-0">
                <span className="text-xs text-[#68665F] truncate max-w-xs">
                  Form: <strong className="text-[#292720]">{form?.title}</strong>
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