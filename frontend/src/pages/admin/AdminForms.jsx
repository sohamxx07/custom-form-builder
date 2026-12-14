import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  FileText,
  FileCheck2,
  FileEdit,
  Inbox,
  RefreshCw,
  Loader2,
  ArrowUpRight,
  Layers,
} from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminPageHeader,
  AdminStatCard,
  AdminPanel,
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
  AdminDetailPanel,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const AdminForms = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [searchParams, setSearchParams] = useSearchParams();

  const [forms, setForms] = useState([]);
  const [creators, setCreators] = useState([]);
  const [summary, setSummary] = useState({ totalForms: 0, publishedForms: 0, draftForms: 0, totalResponses: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [creatorFilter, setCreatorFilter] = useState(searchParams.get('creatorId') || 'all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [selectedFormId, setSelectedFormId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const fetchForms = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getAllForms({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        creatorId: creatorFilter,
      });
      setForms(data?.forms || []);
      setCreators(data?.creators || []);
      setSummary(data?.summary || { totalForms: 0, publishedForms: 0, draftForms: 0, totalResponses: 0 });
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform forms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms(1, scope);
    setPage(1);
  }, [statusFilter, creatorFilter, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchForms(1, scope);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCreatorFilter('all');
    setSortBy('newest');
    setPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const sortedForms = useMemo(() => {
    if (sortBy === 'responses') {
      return [...forms].sort((a, b) => Number(b.responseCount ?? 0) - Number(a.responseCount ?? 0));
    }
    if (sortBy === 'title') {
      return [...forms].sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    }
    if (sortBy === 'updated') {
      return [...forms].sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt).getTime() -
          new Date(a.updatedAt || a.createdAt).getTime()
      );
    }
    return forms;
  }, [forms, sortBy]);

  const openFormDetails = async (formId) => {
    setSelectedFormId(formId);
    setDetailData(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const data = await adminService.getFormDetails(formId, { scope });
      setDetailData(data?.form || null);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load form details.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdminShell
      title="All Forms Explorer"
      subtitle="Platform-wide read-only directory of forms created across users within the active scope."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchForms(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-5 cf-enter">
        <AdminPageHeader
          badge="Admin Console · Forms"
          title="Platform Forms Directory"
          description="Read-only platform-wide catalog showing form ownership, publishing status, field schemas, and submission counts."
        />

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <AdminStatCard
            label="Total Forms"
            value={summary.totalForms ?? 0}
            hint="Matching active scope & filters"
            icon={FileText}
            tone="blue"
          />
          <AdminStatCard
            label="Published Forms"
            value={summary.publishedForms ?? 0}
            hint="Live & accepting submissions"
            icon={FileCheck2}
            tone="emerald"
          />
          <AdminStatCard
            label="Draft Forms"
            value={summary.draftForms ?? 0}
            hint="Unpublished drafts"
            icon={FileEdit}
            tone="amber"
          />
          <AdminStatCard
            label="Associated Responses"
            value={summary.totalResponses ?? 0}
            hint="Total submissions on listed forms"
            icon={Inbox}
            tone="cyan"
          />
        </div>

        {/* Filters & Search */}
        <div className="rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by form title, creator name/email, or #ID..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              aria-label="Filter by form status"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>

            <select
              value={creatorFilter}
              onChange={(e) => setCreatorFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] max-w-[220px] focus:outline-none focus:border-[#4F46E5]"
              aria-label="Filter by creator"
            >
              <option value="all">All Creators</option>
              {creators.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.email})
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              aria-label="Sort forms"
            >
              <option value="newest">Sort: Server Order</option>
              <option value="updated">Sort: Last Updated</option>
              <option value="responses">Sort: Most Responses</option>
              <option value="title">Sort: Title (A–Z)</option>
            </select>

            {(statusFilter !== 'all' || creatorFilter !== 'all' || search || sortBy !== 'newest') && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-xs text-[#4F46E5]">
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Results Table */}
        {loading && forms.length === 0 ? (
          <AdminLoadingState label="Loading platform forms..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => fetchForms(page)} />
        ) : sortedForms.length === 0 ? (
          <AdminEmptyState
            icon={FileText}
            title="No forms found in this scope"
            description="Try clearing search filters or switching the analytics environment scope."
          />
        ) : (
          <AdminPanel contentClassName="p-0">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Form Title</th>
                    <th className="py-3 px-3.5 font-semibold">Owner</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Status</th>
                    <th className="py-3 px-3.5 font-semibold">Responses</th>
                    <th className="py-3 px-3.5 font-semibold">Updated / Created</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {sortedForms.map((frm) => (
                    <tr key={frm.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#0F172A]">{frm.title}</div>
                        <div className="text-[11px] text-[#64748B] font-mono">
                          #{frm.id} {frm.slug ? `· /f/${frm.slug}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#0F172A]">{frm.creator?.name || 'User'}</div>
                        <div className="text-[11px] text-[#64748B]">{frm.creator?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={frm.creator?.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={frm.status} />
                      </td>
                      <td className="py-3 px-3.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                        {frm.responseCount ?? 0}
                      </td>
                      <td className="py-3 px-3.5 text-[#64748B] whitespace-nowrap">
                        <div>{new Date(frm.updatedAt || frm.createdAt).toLocaleDateString()}</div>
                        <div className="text-[10px]">
                          Created {new Date(frm.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openFormDetails(frm.id)}
                            className="h-7 px-2.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Details
                          </Button>
                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link to={`/admin/responses?formId=${frm.id}`}>
                              <span>Responses</span>
                              <ArrowUpRight className="h-3 w-3 ml-1" />
                            </Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden p-4 space-y-3">
              {sortedForms.map((frm) => (
                <div
                  key={frm.id}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{frm.title}</p>
                      <p className="text-[11px] font-mono text-[#64748B]">
                        #{frm.id} {frm.slug ? `· /f/${frm.slug}` : ''}
                      </p>
                    </div>
                    <AdminStatusBadge status={frm.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span className="truncate">
                      Owner: <strong className="text-[#0F172A]">{frm.creator?.name || 'User'}</strong>
                    </span>
                    <AdminEnvironmentBadge gatewayMode={frm.creator?.gatewayMode} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#CBD5E1]">
                    <span className="font-mono font-semibold text-[#4F46E5]">
                      {frm.responseCount ?? 0} responses
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openFormDetails(frm.id)}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Details
                      </Button>
                      <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                        <Link to={`/admin/responses?formId=${frm.id}`}>
                          <span>Responses</span>
                          <ArrowUpRight className="h-3 w-3 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC]">
              <AdminPagination
                pagination={pagination}
                loading={loading}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  fetchForms(nextPage);
                }}
              />
            </div>
          </AdminPanel>
        )}
      </div>

      {/* Read-only Form Details Slide-Over Panel */}
      <AdminDetailPanel
        open={Boolean(selectedFormId)}
        onClose={() => setSelectedFormId(null)}
        title={detailData?.title || 'Form Details'}
        subtitle="Read-only inspection of form ownership, metadata, and field schema."
        badge={
          detailData ? (
            <div className="flex items-center gap-2">
              <AdminStatusBadge status={detailData.status} />
              <AdminEnvironmentBadge gatewayMode={detailData.creator?.gatewayMode} />
            </div>
          ) : null
        }
      >
        {detailLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
            <span>Loading form details...</span>
          </div>
        ) : detailError ? (
          <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
            {detailError}
          </div>
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-3">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{detailData.title}</p>
                <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                  Form #{detailData.id} {detailData.slug ? `· /f/${detailData.slug}` : ''}
                </p>
              </div>

              {detailData.description && (
                <p className="text-[#64748B]">{detailData.description}</p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#CBD5E1]">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Owner</p>
                  <p className="font-semibold text-[#0F172A] truncate">{detailData.creator?.name || 'User'}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{detailData.creator?.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Responses</p>
                  <p className="font-mono font-bold text-[#0F172A] tabular-nums">{detailData.responseCount ?? 0}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Fields</p>
                  <p className="font-mono font-bold text-[#0F172A] tabular-nums">{detailData.fieldsCount ?? 0}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Created</p>
                  <p className="font-medium text-[#0F172A]">{new Date(detailData.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Form Fields ({detailData.fields?.length ?? 0})</span>
                </h3>
                <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                  <Link to={`/admin/responses?formId=${detailData.id}`} onClick={() => setSelectedFormId(null)}>
                    <span>View Associated Responses</span>
                    <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </div>

              {(!detailData.fields || detailData.fields.length === 0) ? (
                <p className="text-[#64748B] py-4 text-center border border-[#CBD5E1] rounded-xl bg-[#F8FAFC]">
                  No fields configured on this form yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#CBD5E1]">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
                      <tr>
                        <th className="py-2 px-3 font-semibold">#</th>
                        <th className="py-2 px-3 font-semibold">Field Label</th>
                        <th className="py-2 px-3 font-semibold">Type</th>
                        <th className="py-2 px-3 font-semibold">Required</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#CBD5E1]">
                      {detailData.fields.map((fld, idx) => (
                        <tr key={fld.id || idx}>
                          <td className="py-2 px-3 text-[#64748B] font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-semibold text-[#0F172A]">{fld.label}</td>
                          <td className="py-2 px-3 capitalize text-[#64748B]">{fld.type}</td>
                          <td className="py-2 px-3">
                            {fld.required ? (
                              <span className="text-[#F59E0B] font-semibold">Required</span>
                            ) : (
                              <span className="text-[#64748B]">Optional</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </AdminDetailPanel>
    </AdminShell>
  );
};

export default AdminForms;
