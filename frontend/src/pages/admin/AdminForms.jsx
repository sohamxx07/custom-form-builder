import React, { useEffect, useState } from 'react';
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
  AdminStatCard,
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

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
    setPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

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
          tone="blue"
        />
      </div>

      {/* Filters & Search */}
      <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by form status"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>

            <select
              value={creatorFilter}
              onChange={(e) => setCreatorFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white max-w-[220px] focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by creator"
            >
              <option value="all">All Creators</option>
              {creators.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.email})
                </option>
              ))}
            </select>

            {(statusFilter !== 'all' || creatorFilter !== 'all' || search) && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-xs text-[#635BDB]">
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      {loading && forms.length === 0 ? (
        <AdminLoadingState label="Loading platform forms..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => fetchForms(page)} />
      ) : forms.length === 0 ? (
        <AdminEmptyState
          icon={FileText}
          title="No forms found in this scope"
          description="Try clearing search filters or switching the analytics environment scope."
        />
      ) : (
        <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Form Title</th>
                    <th className="py-3 px-3 font-semibold">Creator</th>
                    <th className="py-3 px-3 font-semibold">Environment</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Responses</th>
                    <th className="py-3 px-3 font-semibold">Created</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {forms.map((frm) => (
                    <tr key={frm.id} className="hover:bg-[#0B1120] transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{frm.title}</div>
                        <div className="text-[11px] text-[#94A3B8] font-mono">
                          #{frm.id} {frm.slug ? `Ã‚Â· /f/${frm.slug}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-white">{frm.creator?.name || 'User'}</div>
                        <div className="text-[11px] text-[#94A3B8]">{frm.creator?.email || 'Ã¢â‚¬â€'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <AdminEnvironmentBadge gatewayMode={frm.creator?.gatewayMode} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={frm.status} />
                      </td>
                      <td className="py-3 px-3 font-semibold text-white">
                        {frm.responseCount ?? 0}
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8] whitespace-nowrap">
                        {new Date(frm.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 text-right">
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

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchForms(nextPage);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Read-only Form Details Dialog */}
      <Dialog open={Boolean(selectedFormId)} onOpenChange={() => setSelectedFormId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl p-6 bg-[#141D33] border-white/[0.08]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white">
              Form Details
            </DialogTitle>
            <DialogDescription className="text-xs text-[#94A3B8]">
              Read-only inspection of form metadata and field structure.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#635BDB]" />
              <span>Loading form details...</span>
            </div>
          ) : detailError ? (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {detailError}
            </div>
          ) : detailData ? (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-[#0B1120] border border-white/[0.08] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">{detailData.title}</p>
                    <p className="text-[11px] font-mono text-[#94A3B8] mt-0.5">
                      Form #{detailData.id} {detailData.slug ? `Ã‚Â· /f/${detailData.slug}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <AdminStatusBadge status={detailData.status} />
                    <AdminEnvironmentBadge gatewayMode={detailData.creator?.gatewayMode} />
                  </div>
                </div>

                {detailData.description && (
                  <p className="text-[#94A3B8]">{detailData.description}</p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/[0.08]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Creator</p>
                    <p className="font-semibold text-white truncate">{detailData.creator?.name || 'User'}</p>
                    <p className="text-[11px] text-[#94A3B8] truncate">{detailData.creator?.email}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Responses</p>
                    <p className="font-bold text-white tabular-nums">{detailData.responseCount ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Fields</p>
                    <p className="font-bold text-white tabular-nums">{detailData.fieldsCount ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Created</p>
                    <p className="font-medium text-white">{new Date(detailData.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#635BDB]" />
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
                  <p className="text-[#94A3B8] py-4 text-center border border-white/[0.08] rounded-xl bg-[#0B1120]">
                    No fields configured on this form yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">#</th>
                          <th className="py-2 px-3 font-semibold">Field Label</th>
                          <th className="py-2 px-3 font-semibold">Type</th>
                          <th className="py-2 px-3 font-semibold">Required</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {detailData.fields.map((fld, idx) => (
                          <tr key={fld.id || idx}>
                            <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="py-2 px-3 font-semibold text-white">{fld.label}</td>
                            <td className="py-2 px-3 font-mono text-slate-300">{fld.type}</td>
                            <td className="py-2 px-3">
                              {fld.required ? (
                                <span className="text-rose-600 font-semibold">Required</span>
                              ) : (
                                <span className="text-slate-400">Optional</span>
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
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
};

export default AdminForms;
