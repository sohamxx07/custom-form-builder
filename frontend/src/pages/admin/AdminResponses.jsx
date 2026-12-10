import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Eye, Inbox, RefreshCw, Loader2, ShieldCheck } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminPageHeader,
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

const formatAnswerValue = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const AdminResponses = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [searchParams, setSearchParams] = useSearchParams();

  const [responses, setResponses] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ forms: [], creators: [] });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState(searchParams.get('formId') || 'all');
  const [creatorFilter, setCreatorFilter] = useState(searchParams.get('creatorId') || 'all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedResponseId, setSelectedResponseId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Keep local form/creator filter synced if URL query parameters change
  useEffect(() => {
    const qFormId = searchParams.get('formId') || 'all';
    const qCreatorId = searchParams.get('creatorId') || 'all';
    setFormFilter(qFormId);
    setCreatorFilter(qCreatorId);
  }, [searchParams]);

  const fetchResponses = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getAllResponses({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        formId: formFilter,
        creatorId: creatorFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setResponses(data?.responses || []);
      setFilterOptions(data?.filterOptions || { forms: [], creators: [] });
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform responses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponses(1, scope);
    setPage(1);
  }, [formFilter, creatorFilter, startDate, endDate, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchResponses(1, scope);
  };

  const resetFilters = () => {
    setSearch('');
    setFormFilter('all');
    setCreatorFilter('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const openResponseDetails = async (responseId) => {
    setSelectedResponseId(responseId);
    setDetailData(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const data = await adminService.getResponseDetails(responseId, { scope });
      setDetailData(data);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load response details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const renderAnswersEntries = () => {
    const rawAnswers = detailData?.response?.answers;
    const fields = detailData?.form?.fields || [];

    if (!rawAnswers) return [];
    if (Array.isArray(rawAnswers)) {
      return rawAnswers.map((item, idx) => ({
        key: String(item.fieldId || idx),
        label: item.label || item.key || `Field ${idx + 1}`,
        value: item.value ?? item.maskedValue ?? '',
      }));
    }

    if (typeof rawAnswers === 'object') {
      const fieldLabelByKey = {};
      fields.forEach((f) => {
        if (f.id !== undefined) fieldLabelByKey[String(f.id)] = f.label;
        if (f.key) fieldLabelByKey[String(f.key)] = f.label;
        if (f.label) fieldLabelByKey[String(f.label)] = f.label;
      });
      return Object.entries(rawAnswers).map(([k, v]) => ({
        key: k,
        label: fieldLabelByKey[k] || k,
        value: v,
      }));
    }

    return [];
  };

  const answerEntries = detailData ? renderAnswersEntries() : [];

  return (
    <AdminShell
      title="All Responses Explorer"
      subtitle="Platform-wide read-only response directory across creators and forms."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchResponses(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-5">
        <AdminPageHeader
          badge="Admin Console · Responses"
          title="Platform Responses Explorer"
          description="Inspect respondent submissions across creators and forms with strict privacy masking enabled."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[11px] font-semibold text-[#45CDBB]">
              <ShieldCheck className="h-3 w-3" />
              PAN &amp; Aadhaar Masked
            </span>
          }
        />

        <div className="rounded-xl border border-[#45CDBB]/25 bg-[#45CDBB]/10 px-4 py-2.5 text-xs text-[#F4F7FB] flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#45CDBB]" />
          <span className="text-[#9AA9BC]">
            <strong className="text-[#F4F7FB]">Privacy protection active:</strong> Encrypted PAN and Aadhaar fields remain strictly masked and are never decrypted in Super Admin view.
          </span>
        </div>

        {/* Filters Panel */}
        <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#9AA9BC] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search form title, creator name/email, or #ID..."
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="h-9 text-xs">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={formFilter}
                onChange={(e) => setFormFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 text-xs font-medium text-[#F4F7FB] max-w-[220px] focus:outline-none focus:border-[#6D9EFF]"
                aria-label="Filter by form"
              >
                <option value="all">All Forms</option>
                {(filterOptions.forms || []).map((frm) => (
                  <option key={frm.id} value={String(frm.id)}>
                    {frm.title} (#{frm.id})
                  </option>
                ))}
              </select>

              <select
                value={creatorFilter}
                onChange={(e) => setCreatorFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 text-xs font-medium text-[#F4F7FB] max-w-[220px] focus:outline-none focus:border-[#6D9EFF]"
                aria-label="Filter by creator"
              >
                <option value="all">All Creators</option>
                {(filterOptions.creators || []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#29374A] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#9AA9BC] font-medium flex items-center gap-1.5">
                <span>From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#29374A] bg-[#0B1220] px-2 text-xs text-[#F4F7FB] focus:outline-none focus:border-[#6D9EFF]"
                />
              </label>
              <label className="text-[#9AA9BC] font-medium flex items-center gap-1.5">
                <span>To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#29374A] bg-[#0B1220] px-2 text-xs text-[#F4F7FB] focus:outline-none focus:border-[#6D9EFF]"
                />
              </label>
              {(formFilter !== 'all' || creatorFilter !== 'all' || startDate || endDate || search) && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs text-[#6D9EFF]">
                  Reset Filters
                </Button>
              )}
            </div>

            <div className="text-xs text-[#9AA9BC]">
              Total matching responses: <strong className="font-mono text-[#F4F7FB]">{pagination.total ?? 0}</strong>
            </div>
          </div>
        </div>

        {/* Table */}
        {loading && responses.length === 0 ? (
          <AdminLoadingState label="Loading platform responses..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => fetchResponses(page)} />
        ) : responses.length === 0 ? (
          <AdminEmptyState
            icon={Inbox}
            title="No responses found in this scope"
            description="Try broadening your form, creator, or date filters, or switching analytics scope."
          />
        ) : (
          <AdminPanel contentClassName="p-4 sm:p-5 space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#29374A]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Response ID</th>
                    <th className="py-3 px-3.5 font-semibold">Form</th>
                    <th className="py-3 px-3.5 font-semibold">Owner</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Submitted At</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#29374A]">
                  {responses.map((resp) => (
                    <tr key={resp.id} className="hover:bg-[#1B293B]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5 font-mono font-semibold text-[#F4F7FB]">
                        #{resp.id}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#F4F7FB]">{resp.formTitle}</span>
                          <AdminStatusBadge status={resp.formStatus} />
                        </div>
                        <div className="text-[11px] text-[#9AA9BC] font-mono">Form #{resp.formId}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#F4F7FB]">{resp.creator?.name || 'User'}</div>
                        <div className="text-[11px] text-[#9AA9BC]">{resp.creator?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={resp.creator?.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5 text-[#9AA9BC] whitespace-nowrap">
                        {new Date(resp.submittedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openResponseDetails(resp.id)}
                          className="h-7 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          View Response
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {responses.map((resp) => (
                <div
                  key={resp.id}
                  className="rounded-xl border border-[#29374A] bg-[#0B1220]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-[#45CDBB]">Response #{resp.id}</p>
                      <p className="font-semibold text-[#F4F7FB] truncate">{resp.formTitle}</p>
                    </div>
                    <AdminStatusBadge status={resp.formStatus} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#9AA9BC]">
                    <span className="truncate">Owner: {resp.creator?.name || 'User'}</span>
                    <AdminEnvironmentBadge gatewayMode={resp.creator?.gatewayMode} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#29374A]">
                    <span className="text-[11px] text-[#9AA9BC]">
                      {new Date(resp.submittedAt).toLocaleString()}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openResponseDetails(resp.id)}
                      className="h-7 px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchResponses(nextPage);
              }}
            />
          </AdminPanel>
        )}
      </div>

      {/* Masked Response Details Slide-Over Panel */}
      <AdminDetailPanel
        open={Boolean(selectedResponseId)}
        onClose={() => setSelectedResponseId(null)}
        title={selectedResponseId ? `Response #${selectedResponseId}` : 'Response Details'}
        subtitle="Read-only submission record. PAN and Aadhaar identifiers remain masked and encrypted envelopes are never exposed."
        badge={
          detailData?.form?.status ? <AdminStatusBadge status={detailData.form.status} /> : null
        }
      >
        {detailLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#9AA9BC]">
            <Loader2 className="h-4 w-4 animate-spin text-[#6D9EFF]" />
            <span>Loading response payload...</span>
          </div>
        ) : detailError ? (
          <div className="p-4 rounded-xl bg-[#EF747B]/10 border border-[#EF747B]/30 text-xs text-[#EF747B]">
            {detailError}
          </div>
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#0B1220] border border-[#29374A]">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Form</p>
                <p className="font-bold text-[#F4F7FB] mt-0.5">{detailData.form?.title}</p>
                <div className="mt-1"><AdminStatusBadge status={detailData.form?.status} /></div>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Owner &amp; Submitted</p>
                <p className="font-semibold text-[#F4F7FB] mt-0.5">
                  {detailData.creator?.name || 'User'} ({detailData.creator?.email || '—'})
                </p>
                <p className="text-[#9AA9BC] mt-0.5">
                  {new Date(detailData.response?.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-[#F4F7FB]">Submitted Answers (Protected / Masked)</h3>
              {answerEntries.length === 0 ? (
                <p className="text-[#9AA9BC] py-4 text-center border border-[#29374A] rounded-xl bg-[#0B1220]">
                  No answer fields stored in this submission.
                </p>
              ) : (
                <div className="divide-y divide-[#29374A] rounded-xl border border-[#29374A] bg-[#0B1220]">
                  {answerEntries.map((entry) => (
                    <div key={entry.key} className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="font-semibold text-[#9AA9BC]">{entry.label}</div>
                      <div className="sm:col-span-2 text-[#F4F7FB] break-words font-mono text-[11px]">
                        {formatAnswerValue(entry.value)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </AdminDetailPanel>
    </AdminShell>
  );
};

export default AdminResponses;
