import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  Inbox,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Settings2,
} from 'lucide-react';

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'No submissions yet';
  const time = new Date(dateInput).getTime();
  if (Number.isNaN(time)) return 'No submissions yet';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(dateInput).toLocaleDateString();
}

const ResponsesOverview = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'with_responses' | 'published' | 'draft'

  const fetchForms = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/forms');
      setForms(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load your forms and response counts.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const stats = useMemo(() => {
    const totalForms = forms.length;
    const totalResponses = forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0);
    const activeForms = forms.filter((f) => Number(f.responseCount || 0) > 0).length;
    const publishedForms = forms.filter((f) => f.status === 'published').length;
    return { totalForms, totalResponses, activeForms, publishedForms };
  }, [forms]);

  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...forms]
      .filter((f) => {
        if (filterMode === 'with_responses' && Number(f.responseCount || 0) === 0) {
          return false;
        }
        if (filterMode === 'published' && f.status !== 'published') return false;
        if (filterMode === 'draft' && f.status !== 'draft') return false;
        if (!q) return true;
        return (
          String(f.title || '').toLowerCase().includes(q) ||
          String(f.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const countDiff = Number(b.responseCount || 0) - Number(a.responseCount || 0);
        if (countDiff !== 0) return countDiff;
        const aTime = new Date(a.lastResponseAt || a.updatedAt || a.createdAt).getTime();
        const bTime = new Date(b.lastResponseAt || b.updatedAt || b.createdAt).getTime();
        return bTime - aTime;
      });
  }, [forms, searchQuery, filterMode]);

  return (
    <WorkspaceShell
      variant="dashboard"
      pageTitle="Responses"
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search forms to inspect responses..."
      dashboardNav={{
        totalFormsCount: stats.totalForms,
        totalResponsesCount: stats.totalResponses,
        activeSection: 'responses',
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Midnight Navy Header Banner */}
        <section
          aria-label="Responses Overview Header"
          className="relative overflow-hidden rounded-2xl bg-[#14213D] px-6 py-6 sm:px-8 sm:py-7 text-white shadow-card border border-white/10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-12 h-60 w-60 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #635BDB 0%, transparent 70%)' }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#20B8C5]/35 text-[11px] font-semibold text-[#9AF0F6]">
                <BarChart3 className="h-3.5 w-3.5 text-[#20B8C5]" />
                <span>Responses Hub</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Responses Overview
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Select any parent form below to inspect individual submissions, preview uploaded files, and export formatted Excel (.xlsx) workbooks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link to="/forms">
                <Button
                  variant="outline"
                  className="h-10 px-4 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border-white/20 hover:text-white"
                >
                  <FolderOpen className="h-4 w-4 mr-1.5 text-[#20B8C5]" />
                  My Forms
                </Button>
              </Link>
              <Link to="/forms/new">
                <Button className="h-10 px-4 text-xs font-semibold">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Create New Form
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Overview KPI Row */}
        <section aria-label="Responses Summary Metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            <Card className="border-[#E3E7F0] border-l-4 border-l-[#20B8C5] shadow-card bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#68738A]">Total Submissions</p>
                  <p className="text-2xl font-bold text-[#172033] mt-1 tabular-nums">
                    {loading ? '—' : stats.totalResponses.toLocaleString()}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#E7F8FA] to-[#D1F2F5] text-[#117A84] border border-[#B9ECEF] flex items-center justify-center shrink-0">
                  <Inbox className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-[#635BDB] shadow-card bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#68738A]">Forms With Responses</p>
                  <p className="text-2xl font-bold text-[#172033] mt-1 tabular-nums">
                    {loading ? '—' : stats.activeForms}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] border border-[#DDD5FA] flex items-center justify-center shrink-0">
                  <BarChart3 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-emerald-500 shadow-card bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#68738A]">Published Forms</p>
                  <p className="text-2xl font-bold text-[#172033] mt-1 tabular-nums">
                    {loading ? '—' : stats.publishedForms}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7F0] border-l-4 border-l-[#14213D] shadow-card bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#68738A]">Total Forms</p>
                  <p className="text-2xl font-bold text-[#172033] mt-1 tabular-nums">
                    {loading ? '—' : stats.totalForms}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-[#F5F6FA] text-[#14213D] border border-[#E3E7F0] flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <Card className="border-[#E3E7F0] shadow-card bg-white rounded-xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by parent form name..."
                  className="pl-9 h-9 text-xs bg-[#F5F6FA]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: `All Forms (${stats.totalForms})` },
                  { key: 'with_responses', label: `With Responses (${stats.activeForms})` },
                  { key: 'published', label: 'Published' },
                  { key: 'draft', label: 'Drafts' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterMode(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      filterMode === tab.key
                        ? 'bg-[#635BDB] text-white shadow-2xs'
                        : 'bg-[#F5F6FA] text-[#68738A] hover:text-[#172033] hover:bg-[#EEEAFE]/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center space-y-2 text-xs text-[#68738A]">
                <RefreshCw className="h-5 w-5 animate-spin text-[#635BDB] mx-auto" />
                <p className="font-semibold text-[#172033]">Loading forms and response counts...</p>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center space-y-3">
                <AlertCircle className="h-6 w-6 text-rose-600 mx-auto" />
                <p className="text-xs font-semibold text-rose-800">{error}</p>
                <Button size="sm" onClick={fetchForms} className="h-8 text-xs">
                  Try Again
                </Button>
              </div>
            ) : forms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DDD5FA] bg-[#F5F6FA] p-10 text-center space-y-3">
                <Inbox className="h-8 w-8 text-[#635BDB] mx-auto" />
                <h2 className="text-base font-bold text-[#172033]">No forms created yet</h2>
                <p className="text-xs text-[#68738A] max-w-md mx-auto">
                  Create and publish your first form to collect respondent submissions and view them here organized by form.
                </p>
                <Link to="/forms/new">
                  <Button size="sm" className="mt-1 h-9 text-xs font-semibold">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Your First Form
                  </Button>
                </Link>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E3E7F0] bg-[#F5F6FA] p-8 text-center space-y-2">
                <p className="text-sm font-bold text-[#172033]">No matching forms</p>
                <p className="text-xs text-[#68738A]">
                  Try clearing your search or switching the filter above.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterMode('all');
                  }}
                  className="h-8 text-xs"
                >
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredForms.map((form) => {
                  const respCount = Number(form.responseCount || 0);
                  const isPublished = form.status === 'published';
                  return (
                    <div
                      key={form.id}
                      className="rounded-2xl border border-[#E3E7F0] bg-white hover:border-[#635BDB]/50 hover:shadow-card-hover transition-all p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-xl bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA] flex items-center justify-center shrink-0">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <Link
                                to={`/forms/${form.id}/responses`}
                                className="text-sm font-bold text-[#172033] hover:text-[#635BDB] transition-colors line-clamp-1"
                                title={form.title}
                              >
                                {form.title}
                              </Link>
                              <p className="text-[11px] text-[#68738A] line-clamp-1 mt-0.5">
                                {form.description || 'No description provided'}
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

                        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F5F6FA] border border-[#E3E7F0] text-xs">
                          <Link
                            to={`/forms/${form.id}/responses`}
                            className="font-bold text-[#117A84] hover:text-[#635BDB] flex items-center gap-1.5 tabular-nums transition-colors"
                          >
                            <Inbox className="h-3.5 w-3.5 text-[#20B8C5]" />
                            <span>
                              {respCount.toLocaleString()}{' '}
                              {respCount === 1 ? 'Response' : 'Responses'}
                            </span>
                          </Link>
                          <span className="text-[11px] text-[#68738A] flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeTime(form.lastResponseAt || form.updatedAt || form.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <Link to={`/forms/${form.id}/responses`} className="flex-1">
                          <Button size="sm" className="w-full h-9 text-xs font-semibold rounded-xl">
                            <span>View Responses</span>
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </Button>
                        </Link>
                        <Link to={`/forms/${form.id}/builder`} title="Edit Form in Studio">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl"
                            aria-label={`Edit ${form.title}`}
                          >
                            <Settings2 className="h-4 w-4 text-[#635BDB]" />
                          </Button>
                        </Link>
                        <Link to={`/forms/${form.id}/preview`} title="Preview & Theme">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl"
                            aria-label={`Preview ${form.title}`}
                          >
                            <Palette className="h-4 w-4 text-[#68738A]" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </WorkspaceShell>
  );
};

export default ResponsesOverview;
