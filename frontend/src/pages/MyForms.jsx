import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getPublicFormUrl, copyTextToClipboard } from '../utils/publicFormUrl';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertCircle,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CopyPlus,
  Edit,
  Eye,
  FileText,
  FolderOpen,
  Inbox,
  Layers,
  Loader2,
  MoreHorizontal,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

const FORMS_PER_PAGE = 8;

const ROW_ICON_TONES = [
  { bg: 'bg-[#D97757]/12', text: 'text-[#D97757]', border: 'border-[#D97757]/25' },
  { bg: 'bg-[#4D766B]/12', text: 'text-[#4D766B]', border: 'border-[#4D766B]/25' },
  { bg: 'bg-[#F1EFE9]', text: 'text-[#292720]', border: 'border-[#E7E3DA]' },
];

function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60 * 1000) return 'Just now';
  const mins = Math.floor(diffMs / (60 * 1000));
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return date.toLocaleDateString();
}

const MyForms = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [sortBy, setSortBy] = useState('updated'); // 'updated' | 'responses' | 'name'
  const [page, setPage] = useState(1);

  const [subscription, setSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(true);

  const [publishingId, setPublishingId] = useState(null);
  const [publishedShareForm, setPublishedShareForm] = useState(null);
  const [copiedModalLink, setCopiedModalLink] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [actionBanner, setActionBanner] = useState(null); // { type: 'success' | 'error', message, studioFormId? }

  const [formToDelete, setFormToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchForms = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/forms');
      setForms(response.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your forms.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscription = async () => {
    setSubLoading(true);
    try {
      const response = await api.get('/subscriptions/current');
      setSubscription(response.data?.data || null);
    } catch (_) {
      // Non-blocking fallback
    } finally {
      setSubLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
    fetchSubscription();
  }, []);

  // Real metrics derived strictly from backend data
  const totalCount = forms.length;
  const publishedCount = useMemo(
    () => forms.filter((f) => f.status === 'published').length,
    [forms]
  );
  const draftCount = totalCount - publishedCount;
  const totalResponsesCount = useMemo(
    () => forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0),
    [forms]
  );

  const isPro = subscription?.subscription?.isPro ?? false;
  const canCreateForm = subscription?.usage?.canCreateForm ?? true;
  const formLimit = subscription?.plan?.formLimit ?? 5;
  const remainingForms = subscription?.usage?.remainingForms ?? 5;

  // Existing search + status filter + sort logic
  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = forms.filter((form) => {
      const matchesQuery =
        !q ||
        form.title.toLowerCase().includes(q) ||
        (form.description && form.description.toLowerCase().includes(q));
      if (!matchesQuery) return false;
      if (statusFilter === 'published') return form.status === 'published';
      if (statusFilter === 'draft') return form.status !== 'published';
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'responses') {
        const diff = Number(b.responseCount || 0) - Number(a.responseCount || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'name') {
        return String(a.title || '').localeCompare(String(b.title || ''));
      }
      return (
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
      );
    });
  }, [forms, searchQuery, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredForms.length / FORMS_PER_PAGE));

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, sortBy]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedForms = useMemo(() => {
    const start = (page - 1) * FORMS_PER_PAGE;
    return filteredForms.slice(start, start + FORMS_PER_PAGE);
  }, [filteredForms, page]);

  const handlePublishForm = async (form) => {
    if (!form || publishingId) return;
    setPublishingId(form.id);
    setActionBanner(null);
    try {
      const response = await api.post(`/forms/${form.id}/publish`);
      const updated = response.data?.data;
      const mergedForm = {
        ...form,
        status: updated?.status || 'published',
        slug: updated?.slug || form.slug,
        publicPath: updated?.publicPath || form.publicPath,
        publishedAt: updated?.publishedAt || new Date().toISOString(),
        updatedAt: updated?.updatedAt || new Date().toISOString(),
      };
      const publicUrl = getPublicFormUrl(mergedForm);
      if (!publicUrl) {
        throw new Error('Form published, but the public URL could not be resolved.');
      }
      setForms((prev) =>
        prev.map((item) => (item.id === form.id ? mergedForm : item))
      );
      setPublishedShareForm(mergedForm);
      setActionBanner({
        type: 'success',
        message: `"${form.title}" is now published and live at ${publicUrl}`,
      });
      toast.success(`"${form.title}" published and live.`);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Unable to publish form right now. Please open Form Studio and add at least one field.';
      setActionBanner({
        type: 'error',
        message: msg,
        studioFormId: form.id,
      });
      toast.error(msg);
    } finally {
      setPublishingId(null);
    }
  };

  const handleCopyShareLink = async (form) => {
    const url = getPublicFormUrl(form);
    if (!url) return;
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedId(form.id);
      setActionBanner({
        type: 'success',
        message: `Public form link for "${form.title}" copied to clipboard.`,
      });
      toast.success('Public link copied to clipboard.');
      setTimeout(() => setCopiedId((curr) => (curr === form.id ? null : curr)), 2500);
    } else {
      toast.error('Could not access clipboard. Please copy the public link from Preview.');
    }
  };

  const handleDuplicateForm = async (form) => {
    if (!form || duplicatingId) return;
    setDuplicatingId(form.id);
    setActionBanner(null);
    try {
      const detailRes = await api.get(`/forms/${form.id}`);
      const source = detailRes.data?.data;
      if (!source) throw new Error('Source form details could not be loaded.');

      const createRes = await api.post('/forms', {
        title: `${source.title} (Copy)`,
        description: source.description || undefined,
      });
      const createdForm = createRes.data?.data;
      if (!createdForm?.id) throw new Error('Failed to create duplicated form.');

      if (source.theme && typeof source.theme === 'object') {
        try {
          await api.put(`/forms/${createdForm.id}/theme`, { theme: source.theme });
        } catch {
          // Non-blocking theme copy fallback
        }
      }

      const sortedFields = [...(source.fields || [])].sort(
        (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
      );
      for (const fld of sortedFields) {
        await api.post(`/forms/${createdForm.id}/fields`, {
          label: fld.label,
          type: fld.type,
          required: Boolean(fld.required),
          placeholder: fld.placeholder || '',
          options: Array.isArray(fld.options) ? fld.options : undefined,
          validation: fld.validation || undefined,
        });
      }

      await fetchForms();
      fetchSubscription();
      setActionBanner({
        type: 'success',
        message: `Duplicated "${form.title}" as a new draft.`,
      });
      toast.success(`Duplicated "${form.title}" as draft.`);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Unable to duplicate form. Check your plan quota and try again.';
      setActionBanner({
        type: 'error',
        message: msg,
      });
      toast.error(msg);
    } finally {
      setDuplicatingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!formToDelete) return;
    setDeleting(true);
    setActionBanner(null);
    try {
      await api.delete(`/forms/${formToDelete.id}`);
      const deletedTitle = formToDelete.title;
      setForms((prev) => prev.filter((f) => f.id !== formToDelete.id));
      setFormToDelete(null);
      fetchSubscription();
      setActionBanner({
        type: 'success',
        message: `"${deletedTitle}" was deleted permanently.`,
      });
      toast.success(`"${deletedTitle}" deleted permanently.`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete form. Please try again.';
      setActionBanner({
        type: 'error',
        message: msg,
      });
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const myFormsSidebarFilters = (
    <div className="space-y-1">
      <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400/90 mb-1.5">
        Quick Filter
      </p>

      <button
        type="button"
        onClick={() => setStatusFilter('all')}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-[#F1EFE9] text-[#292720] font-semibold border border-[#E7E3DA]'
            : 'text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5 text-[#D97757]" />
          All Forms
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#F7F5F0] text-[#292720] border border-[#E7E3DA] tabular-nums">
          {totalCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('published')}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-[#368467]/12 text-[#368467] font-semibold border border-[#368467]/25'
            : 'text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#368467]" />
          Published
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#F7F5F0] text-[#292720] border border-[#E7E3DA] tabular-nums">
          {publishedCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('draft')}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-[#D97757]/12 text-[#D97757] font-semibold border border-[#D97757]/25'
            : 'text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#B98137]" />
          Drafts
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#F7F5F0] text-[#292720] border border-[#E7E3DA] tabular-nums">
          {draftCount}
        </span>
      </button>
    </div>
  );

  return (
    <WorkspaceShell
      variant="dashboard"
      pageTitle="My Forms"
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search forms by name..."
      subscriptionData={subscription}
      sidebarExtra={myFormsSidebarFilters}
      dashboardNav={{
        totalFormsCount: totalCount,
        totalResponsesCount,
        activeSection: 'forms',
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Page Header */}
        <section
          aria-label="My Forms Header"
          className="pb-5 border-b border-[#E7E3DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#292720]">
                My Forms
              </h1>
              {!subLoading && (
                <Badge variant={isPro ? 'success' : 'secondary'}>
                  {isPro
                    ? 'Unlimited Pro Quota'
                    : `${remainingForms} of ${formLimit} free slots remaining`}
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#68665F]">
              Create, customize, publish, and track responses across all forms in your workspace.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchForms}
              disabled={loading}
              className="h-9 px-3 text-xs font-medium rounded-lg"
              title="Refresh forms"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            {canCreateForm ? (
              <Link to="/forms/new">
                <Button className="h-9 px-4 rounded-lg font-semibold text-xs">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Create New Form
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => navigate('/pricing')}
                className="h-9 px-4 rounded-lg font-semibold text-xs"
              >
                <Sparkles className="h-4 w-4 mr-1.5" />
                Upgrade to Pro
              </Button>
            )}
          </div>
        </section>

        {/* Overview KPI Row (100% Real Data) */}
        <section aria-label="Forms Overview Metrics">
          <div className="bg-[#FFFFFF] rounded-xl border border-[#E7E3DA] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]">
            <div className="p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#68665F] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97757]" />
                  Total Forms
                </p>
                <p className="font-display text-3xl font-bold text-[#292720] tracking-tight mt-1 tabular-nums">
                  {loading ? '—' : totalCount}
                </p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-[#D97757]/12 text-[#D97757] border border-[#D97757]/25 flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4" />
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#68665F] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#368467]" />
                  Published Forms
                </p>
                <p className="font-display text-3xl font-bold text-[#292720] tracking-tight mt-1 tabular-nums">
                  {loading ? '—' : publishedCount}
                </p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-[#368467]/12 text-[#368467] border border-[#368467]/25 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#68665F] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B98137]" />
                  Draft Forms
                </p>
                <p className="font-display text-3xl font-bold text-[#292720] tracking-tight mt-1 tabular-nums">
                  {loading ? '—' : draftCount}
                </p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-[#B98137]/12 text-[#B98137] border border-[#B98137]/25 flex items-center justify-center shrink-0">
                <Layers className="h-4 w-4" />
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#68665F] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4D766B]" />
                  Total Responses
                </p>
                <p className="font-display text-3xl font-bold text-[#292720] tracking-tight mt-1 tabular-nums">
                  {loading ? '—' : totalResponsesCount.toLocaleString()}
                </p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-[#4D766B]/12 text-[#4D766B] border border-[#4D766B]/25 flex items-center justify-center shrink-0">
                <Inbox className="h-4 w-4" />
              </div>
            </div>
          </div>
        </section>

        {/* Inline Action Feedback Banner */}
        {actionBanner && (
          <div
            role={actionBanner.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              actionBanner.type === 'success'
                ? 'bg-[#368467]/10 border-[#368467]/30 text-[#292720]'
                : 'bg-[#C45C55]/10 border-[#C45C55]/30 text-[#292720]'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {actionBanner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-[#368467] shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-[#C45C55] shrink-0" />
              )}
              <span>{actionBanner.message}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {actionBanner.studioFormId && (
                <Link to={`/forms/${actionBanner.studioFormId}/builder`}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[11px] font-semibold border-[#C45C55]/35 text-[#C45C55] hover:bg-[#C45C55]/10"
                  >
                    Open Studio
                  </Button>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="p-1 rounded text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9] cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Forms Directory Card */}
        <section
          aria-label="Forms Directory"
          className="bg-[#FFFFFF] rounded-xl border border-[#E7E3DA] p-5 space-y-5"
        >
          {/* Search, Status Filter & Sort Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68665F] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by form name..."
                aria-label="Search by form name"
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] text-xs sm:text-sm text-[#292720] placeholder:text-[#68665F]/70 focus:outline-none focus:border-[#D97757] focus:ring-2 focus:ring-[#D97757]/20 transition-colors duration-micro"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68665F] hover:text-[#292720] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2.5 self-start lg:self-auto">
              <div className="flex items-center bg-[#F7F5F0] border border-[#E7E3DA] rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-[#F1EFE9] text-[#D97757] font-semibold border border-[#E7E3DA]'
                      : 'text-[#68665F] hover:text-[#292720] border border-transparent'
                  }`}
                >
                  All Forms ({totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('published')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                    statusFilter === 'published'
                      ? 'bg-[#368467]/15 text-[#368467] font-semibold border border-[#368467]/25'
                      : 'text-[#68665F] hover:text-[#292720] border border-transparent'
                  }`}
                >
                  Published ({publishedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('draft')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                    statusFilter === 'draft'
                      ? 'bg-[#B98137]/15 text-[#B98137] font-semibold border border-[#B98137]/25'
                      : 'text-[#68665F] hover:text-[#292720] border border-transparent'
                  }`}
                >
                  Drafts ({draftCount})
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort forms"
                className="h-9 px-2.5 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] text-xs font-medium text-[#292720] focus:outline-none focus:border-[#D97757] transition-colors duration-micro cursor-pointer"
              >
                <option value="updated">Sort: Last Updated</option>
                <option value="responses">Sort: Most Responses</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Forms Display States */}
          {loading ? (
            <div className="space-y-3 py-2" aria-label="Loading forms">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg bg-[#F7F5F0] border border-[#E7E3DA] px-4 flex items-center justify-between animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-[#F1EFE9]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-44 bg-[#F1EFE9] rounded" />
                      <div className="h-2.5 w-28 bg-[#F1EFE9]/60 rounded" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-20 bg-[#F1EFE9] rounded-md" />
                    <div className="h-7 w-20 bg-[#F1EFE9]/60 rounded-md hidden sm:block" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-[#C45C55]/10 border border-[#C45C55]/30 text-[#292720] p-8 rounded-xl text-center space-y-3">
              <AlertCircle className="h-8 w-8 text-[#C45C55] mx-auto" />
              <div className="space-y-1">
                <p className="font-semibold text-sm text-[#C45C55]">Could not load your forms</p>
                <p className="text-xs text-[#68665F]">{error}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={fetchForms}
                className="text-xs border-[#C45C55]/35 text-[#C45C55] hover:bg-[#C45C55]/10"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Try Again
              </Button>
            </div>
          ) : forms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/70 py-14 px-6 text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-[#FFFFFF] border border-[#D97757]/25 text-[#D97757] mx-auto flex items-center justify-center">
                <FolderOpen className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="text-base font-display font-semibold text-[#292720]">No forms created yet</h2>
                <p className="text-xs sm:text-sm text-[#68665F] leading-relaxed">
                  You haven&apos;t created any forms yet. Build your first form with custom fields, styling presets, and instant response collection.
                </p>
              </div>
              {canCreateForm ? (
                <Link to="/forms/new" className="inline-block">
                  <Button className="h-10 px-5 rounded-lg font-semibold text-xs">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Your First Form
                  </Button>
                </Link>
              ) : (
                <Button
                  onClick={() => navigate('/pricing')}
                  className="h-10 px-5 rounded-lg font-semibold text-xs"
                >
                  <Sparkles className="h-4 w-4 mr-1.5" />
                  Upgrade to Create Forms
                </Button>
              )}
            </div>
          ) : filteredForms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/70 py-12 px-6 text-center space-y-3">
              <Search className="h-7 w-7 text-[#68665F] mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#292720]">No matching forms found</p>
                <p className="text-xs text-[#68665F]">
                  Try adjusting your search keyword or switching status filter tabs.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="text-xs border-[#E7E3DA] text-[#292720]"
              >
                Show All Forms
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Clean Table Layout */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F7F5F0] border-y border-[#E7E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                      <th className="py-2.5 pl-3 pr-3">Form Name</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Created</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Responses</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Last Updated</th>
                      <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap w-[132px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E3DA] text-xs">
                    {paginatedForms.map((form, idx) => {
                      const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                      const isPublished = form.status === 'published';
                      const isPublishing = publishingId === form.id;

                      return (
                        <tr
                          key={form.id}
                          className="group hover:bg-[#F1EFE9]/50 transition-colors duration-micro"
                        >
                          <td className="py-3.5 pl-3 pr-3 min-w-[210px] max-w-[300px]">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`h-9 w-9 rounded-lg ${tone.bg} ${tone.text} border ${tone.border} flex items-center justify-center shrink-0`}
                              >
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <Link
                                  to={`/forms/${form.id}/builder`}
                                  className="font-semibold text-[#292720] hover:text-[#D97757] transition-colors duration-micro truncate block"
                                  title={form.title}
                                >
                                  {form.title}
                                </Link>
                                <span className="text-[11px] text-[#68665F] truncate block">
                                  {form.description || 'No description provided'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-[#68665F] whitespace-nowrap">
                            {new Date(form.createdAt).toLocaleDateString()}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <Badge
                              variant={isPublished ? 'success' : 'secondary'}
                              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                            >
                              {isPublished ? 'Published' : 'Draft'}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <Link
                              to={`/forms/${form.id}/responses`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md bg-[#F7F5F0] hover:bg-[#D97757]/12 border border-[#E7E3DA] hover:border-[#D97757]/30 font-mono font-semibold text-[#292720] hover:text-[#D97757] transition-colors duration-micro tabular-nums"
                              title={`View ${Number(form.responseCount || 0).toLocaleString()} responses for ${form.title}`}
                            >
                              <span>{Number(form.responseCount || 0).toLocaleString()}</span>
                              <span className="text-[10px] font-sans font-medium text-[#68665F]">
                                {Number(form.responseCount || 0) === 1 ? 'Response' : 'Responses'}
                              </span>
                            </Link>
                          </td>

                          <td className="py-3.5 px-3 text-[#68665F] whitespace-nowrap">
                            {formatRelativeTime(form.updatedAt || form.createdAt)}
                          </td>

                          <td
                            className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap w-[132px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1">
                              <Tooltip content="Preview Form">
                                <Link
                                  to={`/forms/${form.id}/preview`}
                                  aria-label={`Preview ${form.title}`}
                                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-transparent text-[#68665F] hover:text-[#4D766B] hover:bg-[#4D766B]/12 transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/40"
                                >
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Tooltip>

                              <Tooltip content="Open Studio (Edit Form)">
                                <Link
                                  to={`/forms/${form.id}/builder`}
                                  aria-label={`Open Studio for ${form.title}`}
                                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-transparent text-[#68665F] hover:text-[#D97757] hover:bg-[#D97757]/12 transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/40"
                                >
                                  <Settings2 className="h-4 w-4" />
                                </Link>
                              </Tooltip>

                              <DropdownMenu>
                                <Tooltip content="More Actions">
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 rounded-lg text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]"
                                      aria-label={`More actions for ${form.title}`}
                                    >
                                      {isPublishing || duplicatingId === form.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin text-[#D97757]" />
                                      ) : (
                                        <MoreHorizontal className="h-4 w-4" />
                                      )}
                                    </Button>
                                  </DropdownMenuTrigger>
                                </Tooltip>

                                <DropdownMenuContent align="right">
                                  <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/preview`)}>
                                    <Eye className="h-3.5 w-3.5 text-[#4D766B]" />
                                    <span>Preview Form</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/builder`)}>
                                    <Settings2 className="h-3.5 w-3.5 text-[#D97757]" />
                                    <span>Open Studio</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/edit`)}>
                                    <Edit className="h-3.5 w-3.5 text-[#68665F]" />
                                    <span>Edit Form Info</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/responses`)}>
                                    <BarChart3 className="h-3.5 w-3.5 text-[#4D766B]" />
                                    <span>View Responses</span>
                                  </DropdownMenuItem>

                                  <DropdownMenuSeparator />

                                  {isPublished ? (
                                    <DropdownMenuItem onClick={() => handleCopyShareLink(form)}>
                                      {copiedId === form.id ? (
                                        <>
                                          <Check className="h-3.5 w-3.5 text-[#368467]" />
                                          <span className="text-[#368467] font-semibold">Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3.5 w-3.5 text-[#D97757]" />
                                          <span>Copy Link</span>
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      disabled={isPublishing}
                                      onClick={() => handlePublishForm(form)}
                                    >
                                      <Send className="h-3.5 w-3.5 text-[#D97757]" />
                                      <span>{isPublishing ? 'Publishing...' : 'Publish Form'}</span>
                                    </DropdownMenuItem>
                                  )}

                                  <DropdownMenuItem
                                    disabled={duplicatingId === form.id}
                                    onClick={() => handleDuplicateForm(form)}
                                  >
                                    <CopyPlus className="h-3.5 w-3.5 text-[#68665F]" />
                                    <span>
                                      {duplicatingId === form.id ? 'Duplicating...' : 'Duplicate Form'}
                                    </span>
                                  </DropdownMenuItem>

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    onClick={() => setFormToDelete(form)}
                                    className="text-[#C45C55] hover:bg-[#C45C55]/10 hover:text-[#C45C55] focus-visible:bg-[#C45C55]/10 focus-visible:text-[#C45C55]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete Form</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Form Cards (< md) */}
              <div className="md:hidden space-y-3">
                {paginatedForms.map((form, idx) => {
                  const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                  const isPublished = form.status === 'published';
                  const isPublishing = publishingId === form.id;

                  return (
                    <div
                      key={form.id}
                      className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-9 w-9 rounded-lg ${tone.bg} ${tone.text} border ${tone.border} flex items-center justify-center shrink-0`}
                          >
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/forms/${form.id}/builder`}
                              className="text-sm font-semibold text-[#292720] truncate block"
                            >
                              {form.title}
                            </Link>
                            <p className="text-[11px] text-[#68665F] truncate">
                              Created {new Date(form.createdAt).toLocaleDateString()} · Updated{' '}
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge
                            variant={isPublished ? 'success' : 'secondary'}
                            className="text-[10px] font-semibold shrink-0"
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </Badge>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-lg text-[#68665F] hover:text-[#292720]"
                                aria-label={`More actions for ${form.title}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="right">
                              <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/preview`)}>
                                <Eye className="h-3.5 w-3.5 text-[#68665F]" />
                                <span>Preview Form</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/edit`)}>
                                <Edit className="h-3.5 w-3.5 text-[#68665F]" />
                                <span>Edit Form Info</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={duplicatingId === form.id}
                                onClick={() => handleDuplicateForm(form)}
                              >
                                <CopyPlus className="h-3.5 w-3.5 text-[#68665F]" />
                                <span>
                                  {duplicatingId === form.id ? 'Duplicating...' : 'Duplicate Form'}
                                </span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setFormToDelete(form)}
                                className="text-[#C45C55] hover:bg-[#C45C55]/10 hover:text-[#C45C55]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete Form</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E7E3DA]">
                        <span className="text-[#68665F]">Submitted Responses</span>
                        <Link
                          to={`/forms/${form.id}/responses`}
                          className="font-semibold text-[#D97757] flex items-center gap-1"
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>
                            {Number(form.responseCount || 0).toLocaleString()}{' '}
                            {Number(form.responseCount || 0) === 1 ? 'Response' : 'Responses'}
                          </span>
                        </Link>
                      </div>

                      {/* Touch-friendly Labeled Action Grid */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link to={`/forms/${form.id}/builder`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="w-full h-9 text-xs font-semibold rounded-lg"
                          >
                            <Settings2 className="h-3.5 w-3.5 mr-1.5 text-[#D97757]" />
                            Open Studio
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/responses`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-medium rounded-lg"
                          >
                            <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#4D766B]" />
                            View Responses
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/edit`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-medium rounded-lg"
                          >
                            <Edit className="h-3.5 w-3.5 mr-1.5" />
                            Edit Form Info
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/preview`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-medium rounded-lg"
                          >
                            <Palette className="h-3.5 w-3.5 mr-1.5" />
                            Preview
                          </Button>
                        </Link>

                        {isPublished ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopyShareLink(form)}
                            className={`w-full h-9 text-xs font-semibold rounded-lg ${
                              copiedId === form.id
                                ? 'border-[#368467]/35 bg-[#368467]/10 text-[#368467]'
                                : ''
                            }`}
                          >
                            {copiedId === form.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 mr-1.5" />
                                Copied Link
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 mr-1.5" />
                                Copy Link
                              </>
                            )}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handlePublishForm(form)}
                            disabled={isPublishing}
                            className="w-full h-9 text-xs font-semibold rounded-lg"
                          >
                            {isPublishing ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                                Publishing...
                              </>
                            ) : (
                              <>
                                <Send className="h-3.5 w-3.5 mr-1.5" />
                                Publish
                              </>
                            )}
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setFormToDelete(form)}
                          className="w-full h-9 text-xs font-medium border-[#C45C55]/35 text-[#C45C55] hover:bg-[#C45C55]/10 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="pt-4 border-t border-[#E7E3DA] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#68665F]">
                  <span>
                    Showing{' '}
                    <strong className="text-[#292720]">
                      {(page - 1) * FORMS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-[#292720]">
                      {Math.min(page * FORMS_PER_PAGE, filteredForms.length)}
                    </strong>{' '}
                    of <strong className="text-[#292720]">{filteredForms.length}</strong> forms
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="h-8 w-8 rounded-lg border border-[#E7E3DA] flex items-center justify-center hover:bg-[#F1EFE9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="Previous forms page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setPage(pg)}
                        className={`h-8 min-w-[2rem] px-2 rounded-lg text-xs font-mono font-semibold transition-colors duration-micro cursor-pointer ${
                          pg === page
                            ? 'bg-[#D97757] text-white'
                            : 'text-[#68665F] hover:bg-[#F1EFE9] hover:text-[#292720]'
                        }`}
                      >
                        {pg}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="h-8 w-8 rounded-lg border border-[#E7E3DA] flex items-center justify-center hover:bg-[#F1EFE9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="Next forms page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(formToDelete)} onOpenChange={() => setFormToDelete(null)}>
        <DialogContent className="max-w-md rounded-xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#C45C55]/12 border border-[#C45C55]/30 text-[#C45C55] flex items-center justify-center mb-3">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#292720]">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#68665F] mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-[#292720]">&quot;{formToDelete?.title}&quot;</strong>? This
              action is permanent and will remove all form fields and respondent submissions.
              {!isPro && (
                <span className="block mt-2 font-semibold text-[#C45C55]">
                  Important: Deleting a form does not restore your lifetime Free Plan creation quota.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setFormToDelete(null)}
              disabled={deleting}
              className="w-full sm:w-auto text-xs h-10 rounded-lg font-semibold"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
              className="w-full sm:w-auto text-xs h-10 rounded-lg font-semibold"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publish Success / Public URL Dialog */}
      <Dialog
        open={Boolean(publishedShareForm)}
        onOpenChange={(open) => {
          if (!open) {
            setPublishedShareForm(null);
            setCopiedModalLink(false);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="success" className="text-[11px] font-semibold">
                Published
              </Badge>
            </div>
            <DialogTitle className="text-xl font-bold">
              Your form is live!
            </DialogTitle>
            <DialogDescription>
              &ldquo;{publishedShareForm?.title}&rdquo; is published. Share this public URL with respondents to collect submissions.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label htmlFor="myforms-published-url" className="text-xs font-semibold block">
              Public Form URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="myforms-published-url"
                readOnly
                value={getPublicFormUrl(publishedShareForm)}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 h-10 rounded-lg border border-border bg-background px-3 font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const ok = await copyTextToClipboard(getPublicFormUrl(publishedShareForm));
                  if (ok) {
                    setCopiedModalLink(true);
                    toast.success('Public link copied to clipboard.');
                    setTimeout(() => setCopiedModalLink(false), 2000);
                  }
                }}
                className="shrink-0 h-10 px-3.5 text-xs font-semibold"
              >
                {copiedModalLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1.5" />
                    Copy Link
                  </>
                )}
              </Button>
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2 flex-col-reverse sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPublishedShareForm(null)}
              className="w-full sm:w-auto h-10 px-4 text-xs font-semibold"
            >
              Done
            </Button>
            {getPublicFormUrl(publishedShareForm) && (
              <Button asChild className="w-full sm:w-auto h-10 px-4 text-xs font-semibold">
                <a
                  href={getPublicFormUrl(publishedShareForm)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Form
                </a>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
};

export default MyForms;
