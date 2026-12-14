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
      <div className="space-y-5 cf-enter">
        <AdminPageHeader
          badge="Admin Console · Responses"
          title="Platform Responses Explorer"
          description="Inspect respondent submissions across creators and forms with strict privacy masking enabled."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/25 text-[11px] font-semibold text-[#10B981]">
              <ShieldCheck className="h-3 w-3" />
              PAN &amp; Aadhaar Masked
            </span>
          }
        />

        <div className="rounded-xl border border-[#10B981]/25 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#0F172A] flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span className="text-[#64748B]">
            <strong className="text-[#0F172A]">Privacy protection active:</strong> Encrypted PAN and Aadhaar fields remain strictly masked and are never decrypted in Super Admin view.
          </span>
        </div>

        {/* Filters Panel */}
        <div className="rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] max-w-[220px] focus:outline-none focus:border-[#4F46E5]"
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
                className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] max-w-[220px] focus:outline-none focus:border-[#4F46E5]"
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CBD5E1] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#64748B] font-medium flex items-center gap-1.5">
                <span>From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
                />
              </label>
              <label className="text-[#64748B] font-medium flex items-center gap-1.5">
                <span>To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
                />
              </label>
              {(formFilter !== 'all' || creatorFilter !== 'all' || startDate || endDate || search) && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs text-[#4F46E5]">
                  Reset Filters
                </Button>
              )}
            </div>

            <div className="text-xs text-[#64748B]">
              Total matching responses: <strong className="font-mono text-[#0F172A]">{pagination.total ?? 0}</strong>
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
          <AdminPanel contentClassName="p-0">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Response ID</th>
                    <th className="py-3 px-3.5 font-semibold">Form</th>
                    <th className="py-3 px-3.5 font-semibold">Owner</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Submitted At</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {responses.map((resp) => (
                    <tr key={resp.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5 font-mono font-semibold text-[#0F172A]">
                        #{resp.id}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#0F172A]">{resp.formTitle}</span>
                          <AdminStatusBadge status={resp.formStatus} />
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono">Form #{resp.formId}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#0F172A]">{resp.creator?.name || 'User'}</div>
                        <div className="text-[11px] text-[#64748B]">{resp.creator?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={resp.creator?.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5 text-[#64748B] whitespace-nowrap">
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
            <div className="md:hidden p-4 space-y-3">
              {responses.map((resp) => (
                <div
                  key={resp.id}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-[#10B981]">Response #{resp.id}</p>
                      <p className="font-semibold text-[#0F172A] truncate">{resp.formTitle}</p>
                    </div>
                    <AdminStatusBadge status={resp.formStatus} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span className="truncate">Owner: {resp.creator?.name || 'User'}</span>
                    <AdminEnvironmentBadge gatewayMode={resp.creator?.gatewayMode} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#CBD5E1]">
                    <span className="text-[11px] text-[#64748B]">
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

            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC]">
              <AdminPagination
                pagination={pagination}
                loading={loading}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  fetchResponses(nextPage);
                }}
              />
            </div>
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
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
            <span>Loading response payload...</span>
          </div>
        ) : detailError ? (
          <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
            {detailError}
          </div>
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1]">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Form</p>
                <p className="font-bold text-[#0F172A] mt-0.5">{detailData.form?.title}</p>
                <div className="mt-1"><AdminStatusBadge status={detailData.form?.status} /></div>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Owner &amp; Submitted</p>
                <p className="font-semibold text-[#0F172A] mt-0.5">
                  {detailData.creator?.name || 'User'} ({detailData.creator?.email || '—'})
                </p>
                <p className="text-[#64748B] mt-0.5">
                  {new Date(detailData.response?.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-[#0F172A]">Submitted Answers (Protected / Masked)</h3>
              {answerEntries.length === 0 ? (
                <p className="text-[#64748B] py-4 text-center border border-[#CBD5E1] rounded-xl bg-[#F8FAFC]">
                  No answer fields stored in this submission.
                </p>
              ) : (
                <div className="divide-y divide-[#CBD5E1] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]">
                  {answerEntries.map((entry) => (
                    <div key={entry.key} className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="font-semibold text-[#64748B]">{entry.label}</div>
                      <div className="sm:col-span-2 text-[#0F172A] break-words font-mono text-[11px]">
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
