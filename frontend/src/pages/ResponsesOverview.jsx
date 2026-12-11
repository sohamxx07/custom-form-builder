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
        {/* Editorial Header Strip */}
        <section
          aria-label="Responses Overview Header"
          className="cf-enter pb-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A]">
              Responses Overview
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              Select any parent form below to inspect individual submissions, preview uploaded files, and export formatted Excel (.xlsx) workbooks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to="/forms">
              <Button variant="outline" className="h-9 px-3.5 text-xs font-semibold">
                <FolderOpen className="h-3.5 w-3.5 mr-1.5 text-[#4F46E5]" />
                My Forms
              </Button>
            </Link>
            <Link to="/forms/new">
              <Button className="group h-9 px-4 text-xs font-semibold">
                <Plus className="h-4 w-4 mr-1.5 transition-transform duration-200 group-hover:rotate-90" />
                Create New Form
              </Button>
            </Link>
          </div>
        </section>

        {/* Tactile 4-Column Overview KPI Cards */}
        <section aria-label="Responses Summary Metrics" className="cf-enter-delay-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 flex items-center justify-between gap-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" />
              <div>
                <p className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                  Total Submissions
                </p>
                <p className="font-display text-3xl font-bold text-[#0F172A] mt-1 tabular-nums">
                  {loading ? '—' : stats.totalResponses.toLocaleString()}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Inbox className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 flex items-center justify-between gap-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8]" />
              <div>
                <p className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0EA5E9]" />
                  Forms With Responses
                </p>
                <p className="font-display text-3xl font-bold text-[#0F172A] mt-1 tabular-nums">
                  {loading ? '—' : stats.activeForms}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[#F0F9FF] text-[#0284C7] border border-[#BAE6FD] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 flex items-center justify-between gap-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#10B981] to-[#34D399]" />
              <div>
                <p className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  Published Forms
                </p>
                <p className="font-display text-3xl font-bold text-[#0F172A] mt-1 tabular-nums">
                  {loading ? '—' : stats.publishedForms}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 flex items-center justify-between gap-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#64748B] to-[#94A3B8]" />
              <div>
                <p className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                  Total Forms
                </p>
                <p className="font-display text-3xl font-bold text-[#0F172A] mt-1 tabular-nums">
                  {loading ? '—' : stats.totalForms}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <FileText className="h-4.5 w-4.5" />
              </div>
            </div>
          </div>
        </section>

        {/* Search & Filter Directory */}
        <Card className="cf-enter-delay-2 border-[#E2E8F0] bg-white rounded-2xl cf-shadow-soft">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by parent form name..."
                  aria-label="Search by parent form name"
                  className="pl-9 h-9 text-xs bg-[#F8FAFC]"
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                      filterMode === tab.key
                        ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold border border-[#C7D2FE] shadow-2xs'
                        : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] border border-[#E2E8F0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                {(searchQuery.trim() || filterMode !== 'all') && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterMode('all');
                    }}
                    className="h-8 px-2.5 text-xs text-[#64748B] hover:text-[#0F172A]"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center space-y-2 text-xs text-[#64748B]">
                <RefreshCw className="h-5 w-5 animate-spin text-[#4F46E5] mx-auto" />
                <p className="font-semibold text-[#0F172A]">Loading forms and response counts...</p>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-center space-y-3">
                <AlertCircle className="h-6 w-6 text-[#EF4444] mx-auto" />
                <p className="text-xs font-semibold text-[#EF4444]">{error}</p>
                <Button size="sm" onClick={fetchForms} className="h-8 text-xs">
                  Try Again
                </Button>
              </div>
            ) : forms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-10 text-center space-y-3">
                <Inbox className="h-8 w-8 text-[#4F46E5] mx-auto" />
                <h2 className="font-display text-base font-semibold text-[#0F172A]">No forms created yet</h2>
                <p className="text-xs text-[#64748B] max-w-md mx-auto">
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
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0F172A]">No matching forms</p>
                <p className="text-xs text-[#64748B]">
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
                      className="cf-card-interactive cf-shadow-soft rounded-2xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between gap-4 group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <Link
                                to={`/forms/${form.id}/responses`}
                                className="font-display text-sm font-bold text-[#0F172A] hover:text-[#4F46E5] transition-colors duration-150 line-clamp-1"
                                title={form.title}
                              >
                                {form.title}
                              </Link>
                              <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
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

                        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                          <Link
                            to={`/forms/${form.id}/responses`}
                            className="font-semibold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1.5 tabular-nums transition-colors duration-150"
                          >
                            <Inbox className="h-3.5 w-3.5" />
                            <span>
                              {respCount.toLocaleString()}{' '}
                              {respCount === 1 ? 'Response' : 'Responses'}
                            </span>
                          </Link>
                          <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeTime(form.lastResponseAt || form.updatedAt || form.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <Link to={`/forms/${form.id}/responses`} className="flex-1">
                          <Button size="sm" className="group/btn w-full h-9 text-xs font-semibold rounded-xl">
                            <span>View Responses</span>
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5 cf-icon-shift" />
                          </Button>
                        </Link>
                        <Link to={`/forms/${form.id}/builder`} title="Edit Form in Studio">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl"
                            aria-label={`Edit ${form.title}`}
                          >
                            <Settings2 className="h-4 w-4 text-[#4F46E5]" />
                          </Button>
                        </Link>
                        <Link to={`/forms/${form.id}/preview`} title="Preview & Theme">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl"
                            aria-label={`Preview ${form.title}`}
                          >
                            <Palette className="h-4 w-4 text-[#64748B]" />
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
