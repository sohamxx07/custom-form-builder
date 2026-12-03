import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
  { bg: 'bg-slate-100', text: 'text-[#17243A]', border: 'border-slate-200' },
  { bg: 'bg-blue-50', text: 'text-[#2563EB]', border: 'border-blue-100' },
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
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Unable to publish form right now. Please open Form Studio and add at least one field.';
      setActionBanner({
        type: 'error',
        message: msg,
        studioFormId: form.id,
      });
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
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete form. Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const myFormsSidebarFilters = (
    <div className="space-y-1">
      <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
        Quick Filter
      </p>

      <button
        type="button"
        onClick={() => setStatusFilter('all')}
        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-white/15 text-white font-semibold'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5" />
          All Forms
        </span>
        <span className="text-[11px] font-semibold">{totalCount}</span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('published')}
        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Published
        </span>
        <span className="text-[11px] font-semibold">{publishedCount}</span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('draft')}
        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-blue-500/20 text-blue-300 font-semibold'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5" />
          Drafts
        </span>
        <span className="text-[11px] font-semibold">{draftCount}</span>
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
          className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
                My Forms
              </h1>
              {!subLoading && (
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    isPro
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {isPro
                    ? 'Unlimited Pro Quota'
                    : `${remainingForms} of ${formLimit} free slots remaining`}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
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
              className="h-10 px-3 text-xs font-medium border-slate-200 text-slate-600 hover:text-[#0F172A] rounded-lg"
              title="Refresh forms"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            {canCreateForm ? (
              <Link to="/forms/new">
                <Button className="h-10 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs shadow-none">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Create New Form
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => navigate('/pricing')}
                className="h-10 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs shadow-none"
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
            <Card className="border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] bg-white rounded-xl">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-slate-100 text-[#17243A] flex items-center justify-center border border-slate-200/80 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Total Forms</p>
                  <p className="text-2xl font-bold text-[#0F172A] tracking-tight mt-0.5">
                    {loading ? '—' : totalCount}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] bg-white rounded-xl">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-[#16A36A] flex items-center justify-center border border-emerald-100 shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Published Forms</p>
                  <p className="text-2xl font-bold text-[#0F172A] tracking-tight mt-0.5">
                    {loading ? '—' : publishedCount}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] bg-white rounded-xl">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200/80 shrink-0">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Draft Forms</p>
                  <p className="text-2xl font-bold text-[#0F172A] tracking-tight mt-0.5">
                    {loading ? '—' : draftCount}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] bg-white rounded-xl">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center border border-blue-100 shrink-0">
                  <Inbox className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Total Responses</p>
                  <p className="text-2xl font-bold text-[#0F172A] tracking-tight mt-0.5">
                    {loading ? '—' : totalResponsesCount.toLocaleString()}
                  </p>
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
          className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-5"
        >
          {/* Search & Simple Status Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by form name..."
                aria-label="Search by form name"
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-200 bg-slate-50 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-blue-600/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#17243A] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                All Forms ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('published')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'published'
                    ? 'bg-[#16A36A] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Published ({publishedCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('draft')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'draft'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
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
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-14 px-6 text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-white border border-slate-200 text-[#2563EB] mx-auto flex items-center justify-center shadow-2xs">
                <FolderOpen className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="text-base font-bold text-[#0F172A]">No forms created yet</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  You haven&apos;t created any forms yet. Build your first form with custom fields, styling presets, and instant response collection.
                </p>
              </div>
              {canCreateForm ? (
                <Link to="/forms/new" className="inline-block">
                  <Button className="h-10 px-5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs shadow-none">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Your First Form
                  </Button>
                </Link>
              ) : (
                <Button
                  onClick={() => navigate('/pricing')}
                  className="h-10 px-5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs shadow-none"
                >
                  <Sparkles className="h-4 w-4 mr-1.5" />
                  Upgrade to Create Forms
                </Button>
              )}
            </div>
          ) : filteredForms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-12 px-6 text-center space-y-3">
              <Search className="h-7 w-7 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A]">No matching forms found</p>
                <p className="text-xs text-slate-500">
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
                    <tr className="bg-slate-50/90 border-y border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 pl-3 pr-3">Form Name</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Created</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Responses</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Last Updated</th>
                      <th className="py-2.5 pl-3 pr-3 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {paginatedForms.map((form, idx) => {
                      const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                      const isPublished = form.status === 'published';
                      const isPublishing = publishingId === form.id;

                      return (
                        <tr
                          key={form.id}
                          className="hover:bg-slate-50/70 transition-colors"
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
                                  className="font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors truncate block"
                                  title={form.title}
                                >
                                  {form.title}
                                </Link>
                                <span className="text-[11px] text-slate-500 truncate block">
                                  {form.description || 'No description provided'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {new Date(form.createdAt).toLocaleDateString()}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <Badge
                              variant="secondary"
                              className={
                                isPublished
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full'
                              }
                            >
                              {isPublished ? 'Published' : 'Draft'}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <Link
                              to={`/forms/${form.id}/responses`}
                              className="inline-flex items-center justify-center min-w-[2.5rem] px-2.5 py-1 rounded-md bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors"
                              title="View Responses"
                            >
                              {Number(form.responseCount || 0).toLocaleString()}
                            </Link>
                          </td>

                          <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                            {formatRelativeTime(form.updatedAt || form.createdAt)}
                          </td>

                          <td className="py-3.5 pl-3 pr-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <Link to={`/forms/${form.id}/builder`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-semibold border-slate-200 text-[#0F172A] hover:border-blue-300 hover:text-[#2563EB] hover:bg-blue-50/50 rounded-lg"
                                >
                                  <Settings2 className="h-3.5 w-3.5 mr-1 text-[#2563EB]" />
                                  Open Studio
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/edit`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-medium border-slate-200 text-slate-700 hover:text-[#0F172A] rounded-lg"
                                  title="Edit Form Info"
                                >
                                  <Edit className="h-3.5 w-3.5 mr-1 text-slate-500" />
                                  Edit
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/preview`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-medium border-slate-200 text-slate-700 hover:text-[#0F172A] rounded-lg"
                                  title="Preview Form"
                                >
                                  <Palette className="h-3.5 w-3.5 mr-1 text-slate-500" />
                                  Preview
                                </Button>
                              </Link>

                              <Link to={`/forms/${form.id}/responses`}>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-[11px] font-medium border-slate-200 text-slate-700 hover:text-[#2563EB] hover:border-blue-300 rounded-lg"
                                  title="View Responses"
                                >
                                  <BarChart3 className="h-3.5 w-3.5 mr-1 text-[#2563EB]" />
                                  Responses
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
                                      : 'border-slate-200 text-slate-700 hover:border-blue-300 hover:text-[#2563EB]'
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
                                  className="h-8 px-2.5 text-[11px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg shadow-none"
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

                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setFormToDelete(form)}
                                className="h-8 px-2 text-[11px] font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg"
                                title="Delete Form"
                                aria-label={`Delete ${form.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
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
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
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
                              className="text-sm font-bold text-[#0F172A] truncate block"
                            >
                              {form.title}
                            </Link>
                            <p className="text-[11px] text-slate-500 truncate">
                              Created {new Date(form.createdAt).toLocaleDateString()} · Updated{' '}
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant="secondary"
                          className={
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold shrink-0'
                              : 'bg-slate-100 text-slate-600 border-slate-200 text-[10px] font-semibold shrink-0'
                          }
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80">
                        <span className="text-slate-500">Submitted Responses</span>
                        <Link
                          to={`/forms/${form.id}/responses`}
                          className="font-semibold text-[#2563EB] flex items-center gap-1"
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>{Number(form.responseCount || 0).toLocaleString()}</span>
                        </Link>
                      </div>

                      {/* Touch-friendly Labeled Action Grid */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link to={`/forms/${form.id}/builder`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-semibold border-slate-200 text-[#0F172A] rounded-lg"
                          >
                            <Settings2 className="h-3.5 w-3.5 mr-1.5 text-[#2563EB]" />
                            Open Studio
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/responses`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-medium border-slate-200 text-slate-700 rounded-lg"
                          >
                            <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#2563EB]" />
                            View Responses
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/edit`} className="w-full">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-9 text-xs font-medium border-slate-200 text-slate-700 rounded-lg"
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
                            className="w-full h-9 text-xs font-medium border-slate-200 text-slate-700 rounded-lg"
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
                                : 'border-slate-200 text-slate-700'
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
                            className="w-full h-9 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg shadow-none"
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
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    Showing{' '}
                    <strong className="text-[#0F172A]">
                      {(page - 1) * FORMS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-[#0F172A]">
                      {Math.min(page * FORMS_PER_PAGE, filteredForms.length)}
                    </strong>{' '}
                    of <strong className="text-[#0F172A]">{filteredForms.length}</strong> forms
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
                            ? 'bg-[#2563EB] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pg}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
            <DialogTitle className="text-xl font-bold text-[#0F172A]">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-[#0F172A]">&quot;{formToDelete?.title}&quot;</strong>? This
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
