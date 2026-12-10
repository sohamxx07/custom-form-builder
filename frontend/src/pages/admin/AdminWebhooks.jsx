import React, { useEffect, useState } from 'react';
import { Search, Webhook, RefreshCw, ShieldCheck } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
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

const AdminWebhooks = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [events, setEvents] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const fetchEvents = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getWebhookEvents({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        eventType: typeFilter,
      });
      setEvents(data?.events || []);
      setEventTypes(data?.availableEventTypes || []);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load webhook events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(1, scope);
    setPage(1);
  }, [statusFilter, typeFilter, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchEvents(1, scope);
  };

  return (
    <AdminShell
      title="Webhook Events"
      subtitle="Sanitized Razorpay webhook audit log. Webhook secrets, signatures, and raw customer payloads are strictly omitted."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchEvents(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <div className="rounded-xl border border-[#DDD5FA] bg-[#EEEAFE]/75 px-4 py-2.5 text-xs text-white flex items-center gap-2 font-medium">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#635BDB]" />
        <span>
          Only structural gateway metadata (`eventId`, `eventType`, entity reference, and processing result) is shown.
        </span>
      </div>

      <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by gateway event ID or event type..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by processing status"
            >
              <option value="all">All Statuses</option>
              <option value="processed">Processed</option>
              <option value="ignored">Ignored</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by event type"
            >
              <option value="all">All Event Types</option>
              {eventTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {loading && events.length === 0 ? (
        <AdminLoadingState label="Loading webhook logs..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => fetchEvents(page)} />
      ) : events.length === 0 ? (
        <AdminEmptyState
          icon={Webhook}
          title="No webhook events match these filters"
          description="Adjust your status or event type filter to see recorded events."
        />
      ) : (
        <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Event Type</th>
                    <th className="py-3 px-3 font-semibold">Gateway Event ID</th>
                    <th className="py-3 px-3 font-semibold">Environment</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Received Date</th>
                    <th className="py-3 px-3 font-semibold">Processing Result (Sanitized)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]/70">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#0B1120]/80">
                      <td className="py-3 px-3 font-semibold text-white">{ev.eventType}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#94A3B8]">{ev.eventId}</td>
                      <td className="py-3 px-3">
                        <AdminEnvironmentBadge gatewayMode={ev.gatewayMode} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={ev.status} />
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8] whitespace-nowrap">
                        {new Date(ev.receivedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[#94A3B8]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="capitalize font-medium text-white">
                            Entity: {ev.processingResult?.entityType || 'unknown'}
                          </span>
                          {ev.processingResult?.gatewayEntityId && (
                            <span className="font-mono text-[10px] bg-[#0B1120] px-2 py-0.5 rounded border border-white/[0.08]">
                              {ev.processingResult.gatewayEntityId}
                            </span>
                          )}
                          {ev.processingResult?.gatewayStatus && (
                            <span className="text-[10px] uppercase font-semibold text-[#635BDB]">
                              ({ev.processingResult.gatewayStatus})
                            </span>
                          )}
                        </div>
                        {ev.processingResult?.errorDescription && (
                          <p className="text-[10px] text-rose-600 mt-1">{ev.processingResult.errorDescription}</p>
                        )}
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
                fetchEvents(nextPage);
              }}
            />
          </CardContent>
        </Card>
      )}
    </AdminShell>
  );
};

export default AdminWebhooks;
