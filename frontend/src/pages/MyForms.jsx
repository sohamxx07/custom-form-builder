import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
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
  Edit,
  FileText,
  FolderOpen,
  Inbox,
  Layers,
  Loader2,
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
  { bg: 'bg-[#EEEAFE]', text: 'text-[#635BDB]', border: 'border-[#DDD5FA]' },
  { bg: 'bg-[#E7F8FA]', text: 'text-[#117A84]', border: 'border-[#B9ECEF]' },
  { bg: 'bg-slate-100', text: 'text-[#14213D]', border: 'border-[#E3E7F0]' },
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
  const [page, setPage] = useState(1);

  const [subscription, setSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(true);

  const [publishingId, setPublishingId] = useState(null);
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

  // Existing search + status filter logic
  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return forms.filter((form) => {
      const matchesQuery =
        !q ||
        form.title.toLowerCase().includes(q) ||
        (form.description && form.description.toLowerCase().includes(q));
      if (!matchesQuery) return false;
      if (statusFilter === 'published') return form.status === 'published';
      if (statusFilter === 'draft') return form.status !== 'published';
      return true;
    });
  }, [forms, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredForms.length / FORMS_PER_PAGE));

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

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
      setForms((prev) =>
        prev.map((item) =>
          item.id === form.id
            ? {
                ...item,
                status: updated?.status || 'published',
                slug: updated?.slug || item.slug,
                publishedAt: updated?.publishedAt || new Date().toISOString(),
                updatedAt: updated?.updatedAt || new Date().toISOString(),
              }
            : item
        )
      );
      setActionBanner({
        type: 'success',
        message: `"${form.title}" is now published and ready to collect responses.`,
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

  const handleCopyShareLink = (form) => {
    if (!form?.slug) return;
    const url = `${window.location.origin}/public/forms/${form.slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form.id);
      setActionBanner({
        type: 'success',
        message: `Public form link for "${form.title}" copied to clipboard.`,
      });
      toast.success('Public link copied to clipboard.');
      setTimeout(() => setCopiedId((curr) => (curr === form.id ? null : curr)), 2500);
    });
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
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-white/15 text-white font-semibold border border-white/15 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5 text-[#20B8C5]" />
          All Forms
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
          {totalCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('published')}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-400/30 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Published
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
          {publishedCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('draft')}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-[#20B8C5]/20 text-[#20B8C5] font-semibold border border-[#20B8C5]/30 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-amber-400" />
          Drafts
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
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
          className="relative overflow-hidden bg-white rounded-2xl border border-[#E3E7F0] shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">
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
            <p className="text-xs sm:text-sm text-[#68738A]">
              Create, customize, publish, and track responses across all forms in your workspace.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchForms}
              disabled={loading}
              className="h-10 px-3 text-xs font-medium rounded-lg"
              title="Refresh forms"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            {canCreateForm ? (
              <Link to="/forms/new">
                <Button className="h-10 px-4 rounded-lg font-semibold text-xs">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Create New Form
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => navigate('/pricing')}
                className="h-10 px-4 rounded-lg font-semibold text-xs"
              >
                <Sparkles className="h-4 w-4 mr-1.5" />
                Upgrade to Pro
              </Button>
            )}
          </div>
        </section>

        {/* Overview KPI Row (100% Real Data) */}
        <section aria-label="Forms Overview Metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            <Card className="border-[#E3E7F0] border-l-4 border-l-[#635BDB] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-[#DDD5FA] transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#635BDB]" />
                    <p className="text-xs font-semibold text-[#68738A]">Total Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[26px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : totalCount}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] flex items-center justify-center border border-[#DDD5FA] shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-emerald-500 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-emerald-200 transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <p className="text-xs font-semibold text-[#68738A]">Published Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[26px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : publishedCount}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-amber-500 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-amber-200 transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <p className="text-xs font-semibold text-[#68738A]">Draft Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[26px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : draftCount}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 shrink-0">
                  <Layers className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-[#20B8C5] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-[#B9ECEF] transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#20B8C5]" />
                    <p className="text-xs font-semibold text-[#68738A]">Total Responses</p>
                  </div>
                  <p className="text-2xl sm:text-[26px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : totalResponsesCount.toLocaleString()}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#E7F8FA] to-[#D1F2F5] text-[#117A84] flex items-center justify-center border border-[#B9ECEF] shrink-0">
                  <Inbox className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Inline Action Feedback Banner */}
        {actionBanner && (
          <div
            role={actionBanner.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              actionBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {actionBanner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-[#16A36A] shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              )}
              <span>{actionBanner.message}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {actionBanner.studioFormId && (
                <Link to={`/forms/${actionBanner.studioFormId}/builder`}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[11px] font-semibold bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    Open Studio
                  </Button>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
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
          className="bg-white rounded-xl border border-[#E3E7F0] shadow-card p-5 space-y-5"
        >
          {/* Search & Simple Status Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68738A] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by form name..."
                aria-label="Search by form name"
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E3E7F0] bg-[#F5F6FA] text-xs sm:text-sm text-[#172033] placeholder:text-[#68738A]/70 focus:outline-none focus:bg-white focus:border-[#635BDB] focus:ring-4 focus:ring-[#635BDB]/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68738A] hover:text-[#172033] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center bg-[#F5F6FA] border border-[#E3E7F0] rounded-lg p-0.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#635BDB] text-white shadow-sm'
                    : 'text-[#68738A] hover:text-[#172033]'
                }`}
              >
                All Forms ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('published')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'published'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-[#68738A] hover:text-[#172033]'
                }`}
              >
                Published ({publishedCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('draft')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'draft'
                    ? 'bg-[#14213D] text-white shadow-sm'
                    : 'text-[#68738A] hover:text-[#172033]'
                }`}
              >
                Drafts ({draftCount})
              </button>
            </div>
          </div>

          {/* Forms Display States */}
          {loading ? (
            <div className="space-y-3 py-2" aria-label="Loading forms">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg bg-slate-50 border border-slate-100 px-4 flex items-center justify-between animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-200" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-44 bg-slate-200 rounded" />
                      <div className="h-2.5 w-28 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-20 bg-slate-200 rounded-md" />
                    <div className="h-7 w-20 bg-slate-100 rounded-md hidden sm:block" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-8 rounded-xl text-center space-y-3">
              <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
              <div className="space-y-1">
                <p className="font-bold text-sm">Could not load your forms</p>
                <p className="text-xs text-rose-600">{error}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={fetchForms}
                className="text-xs bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Try Again
              </Button>
            </div>
          ) : forms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E3E7F0] bg-[#F5F6FA] py-14 px-6 text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-white border border-[#DDD5FA] text-[#635BDB] mx-auto flex items-center justify-center shadow-xs">
                <FolderOpen className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="text-base font-bold text-[#172033]">No forms created yet</h2>
                <p className="text-xs sm:text-sm text-[#68738A] leading-relaxed">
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
            <div className="rounded-xl border border-dashed border-[#E3E7F0] bg-[#F5F6FA] py-12 px-6 text-center space-y-3">
              <Search className="h-7 w-7 text-[#68738A] mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#172033]">No matching forms found</p>
                <p className="text-xs text-[#68738A]">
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
                className="text-xs border-slate-200 text-slate-700"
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
                    <tr className="bg-[#F5F6FA] border-y border-[#E3E7F0] text-[11px] font-semibold uppercase tracking-wider text-[#68738A]">
                      <th className="py-2.5 pl-3 pr-3">Form Name</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Created</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Responses</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Last Updated</th>
                      <th className="py-2.5 pl-3 pr-3 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E7F0]/70 text-xs">
                    {paginatedForms.map((form, idx) => {
                      const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                      const isPublished = form.status === 'published';
                      const isPublishing = publishingId === form.id;

                      return (
                        <tr
                          key={form.id}
                          className="group hover:bg-[#F5F6FA] transition-colors"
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
                                  className="font-semibold text-[#172033] hover:text-[#635BDB] transition-colors truncate block"
                                  title={form.title}
                                >
                                  {form.title}
                                </Link>
                                <span className="text-[11px] text-[#68738A] truncate block">
                                  {form.description || 'No description provided'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-[#68738A] whitespace-nowrap">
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
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md bg-[#F5F6FA] hover:bg-[#EEEAFE] border border-[#E3E7F0] hover:border-[#DDD5FA] font-semibold text-[#172033] hover:text-[#4B42B8] transition-colors tabular-nums"
                              title={`View ${Number(form.responseCount || 0).toLocaleString()} responses for ${form.title}`}
                            >
                              <span>{Number(form.responseCount || 0).toLocaleString()}</span>
                              <span className="text-[10px] font-medium text-[#68738A]">
                                {Number(form.responseCount || 0) === 1 ? 'Response' : 'Responses'}
                              </span>
                            </Link>
                          </td>

                          <td className="py-3.5 px-3 text-[#68738A] whitespace-nowrap">
                            {formatRelativeTime(form.updatedAt || form.createdAt)}
                          </td>

                          <td className="py-3.5 pl-3 pr-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <Link to={`/forms/${form.id}/builder`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  className="h-8 px-2.5 text-[11px] font-semibold rounded-lg"
                                  title="Edit Form in Studio"
                                >
                                  <Settings2 className="h-3.5 w-3.5 mr-1 text-[#635BDB]" />
                                  Open Studio
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/edit`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-medium rounded-lg"
                                  title="Edit Form Info"
                                >
                                  <Edit className="h-3.5 w-3.5 mr-1 text-[#68738A]" />
                                  Edit
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/preview`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-medium rounded-lg"
                                  title="Preview Form"
                                >
                                  <Palette className="h-3.5 w-3.5 mr-1 text-[#68738A]" />
                                  Preview
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/responses`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-semibold hover:text-[#117A84] hover:border-[#20B8C5] hover:bg-[#E7F8FA] rounded-lg"
                                  title={`View Responses for ${form.title}`}
                                >
                                  <BarChart3 className="h-3.5 w-3.5 mr-1 text-[#20B8C5]" />
                                  View Responses
                                </Button>
                              </Link>

                              {isPublished ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyShareLink(form)}
                                  className={`h-8 px-2.5 text-[11px] font-semibold rounded-lg ${
                                    copiedId === form.id
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                      : 'hover:border-[#635BDB] hover:text-[#635BDB]'
                                  }`}
                                  title="Copy Public Link"
                                >
                                  {copiedId === form.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 mr-1" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5 mr-1" />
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
                                  className="h-8 px-2.5 text-[11px] font-semibold rounded-lg"
                                  title="Publish Form"
                                >
                                  {isPublishing ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                      Publishing...
                                    </>
                                  ) : (
                                    <>
                                      <Send className="h-3.5 w-3.5 mr-1" />
                                      Publish
                                    </>
                                  )}
                                </Button>
                              )}

                              <Tooltip content="Delete Form">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setFormToDelete(form)}
                                  className="h-8 w-8 p-0 text-[11px] font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg"
                                  aria-label={`Delete ${form.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </Tooltip>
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
                      className="rounded-xl border border-[#E3E7F0] bg-[#F5F6FA]/70 p-4 space-y-3"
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
                              className="text-sm font-bold text-[#172033] truncate block"
                            >
                              {form.title}
                            </Link>
                            <p className="text-[11px] text-[#68738A] truncate">
                              Created {new Date(form.createdAt).toLocaleDateString()} · Updated{' '}
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant={isPublished ? 'success' : 'secondary'}
                          className="text-[10px] font-semibold shrink-0"
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E3E7F0]">
                        <span className="text-[#68738A]">Submitted Responses</span>
                        <Link
                          to={`/forms/${form.id}/responses`}
                          className="font-semibold text-[#635BDB] flex items-center gap-1"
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
                            <Settings2 className="h-3.5 w-3.5 mr-1.5 text-[#635BDB]" />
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
                            <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#20B8C5]" />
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
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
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
                          className="w-full h-9 text-xs font-medium border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg"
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
                <div className="pt-4 border-t border-[#E3E7F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#68738A]">
                  <span>
                    Showing{' '}
                    <strong className="text-[#172033]">
                      {(page - 1) * FORMS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-[#172033]">
                      {Math.min(page * FORMS_PER_PAGE, filteredForms.length)}
                    </strong>{' '}
                    of <strong className="text-[#172033]">{filteredForms.length}</strong> forms
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="h-8 w-8 rounded-lg border border-[#E3E7F0] flex items-center justify-center hover:bg-[#F5F6FA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="Previous forms page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setPage(pg)}
                        className={`h-8 min-w-[2rem] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          pg === page
                            ? 'bg-[#635BDB] text-white'
                            : 'text-[#68738A] hover:bg-[#EEEAFE] hover:text-[#4B42B8]'
                        }`}
                      >
                        {pg}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="h-8 w-8 rounded-lg border border-[#E3E7F0] flex items-center justify-center hover:bg-[#F5F6FA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-3">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#172033]">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#68738A] mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-[#172033]">&quot;{formToDelete?.title}&quot;</strong>? This
              action is permanent and will remove all form fields and respondent submissions.
              {!isPro && (
                <span className="block mt-2 font-semibold text-rose-600">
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
    </WorkspaceShell>
  );
};

export default MyForms;
