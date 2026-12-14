import React, { useEffect, useMemo, useState } from 'react';
import { Search, Webhook, RefreshCw, ShieldCheck, Eye } from 'lucide-react';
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
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [selectedEvent, setSelectedEvent] = useState(null);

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

  const sortedEvents = useMemo(() => {
    if (sortBy === 'oldest') {
      return [...events].sort(
        (a, b) => new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime()
      );
    }
    if (sortBy === 'status') {
      return [...events].sort((a, b) => String(a.status || '').localeCompare(String(b.status || '')));
    }
    return events;
  }, [events, sortBy]);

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
      <div className="space-y-5 cf-enter">
        <AdminPageHeader
          badge="Admin Console · Operational Monitor"
          title="Webhook Event Log"
          description="Monitor Razorpay gateway webhook deliveries, processing states, and sanitized entity references."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#4F46E5]/12 border border-[#4F46E5]/25 text-[11px] font-semibold text-[#4F46E5]">
              <ShieldCheck className="h-3 w-3" />
              Sanitized Audit View
            </span>
          }
        />

        <div className="rounded-xl border border-[#4F46E5]/25 bg-[#4F46E5]/10 px-4 py-2.5 text-xs text-[#0F172A] flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#4F46E5]" />
          <span className="text-[#64748B]">
            Only structural gateway metadata (<code className="text-[#0F172A] font-mono">eventId</code>,{' '}
            <code className="text-[#0F172A] font-mono">eventType</code>, entity reference, and processing result) is shown.
          </span>
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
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
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              aria-label="Filter by event type"
            >
              <option value="all">All Event Types</option>
              {eventTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              aria-label="Sort webhook events"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="status">Sort: Status</option>
            </select>
          </div>
        </div>

        {loading && events.length === 0 ? (
          <AdminLoadingState label="Loading webhook logs..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => fetchEvents(page)} />
        ) : sortedEvents.length === 0 ? (
          <AdminEmptyState
            icon={Webhook}
            title="No webhook events match these filters"
            description="Adjust your status or event type filter to see recorded events."
          />
        ) : (
          <AdminPanel contentClassName="p-0">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Event Type</th>
                    <th className="py-3 px-3.5 font-semibold">Gateway Event ID</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Status</th>
                    <th className="py-3 px-3.5 font-semibold">Received Date</th>
                    <th className="py-3 px-3.5 font-semibold">Processing Result (Sanitized)</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {sortedEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5 font-semibold text-[#0F172A]">{ev.eventType}</td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#64748B]">{ev.eventId}</td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={ev.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={ev.status} />
                      </td>
                      <td className="py-3 px-3.5 text-[#64748B] whitespace-nowrap">
                        {new Date(ev.receivedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3.5 text-[11px] text-[#64748B]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="capitalize font-medium text-[#0F172A]">
                            Entity: {ev.processingResult?.entityType || 'unknown'}
                          </span>
                          {ev.processingResult?.gatewayEntityId && (
                            <span className="font-mono text-[10px] bg-[#F8FAFC] px-2 py-0.5 rounded border border-[#CBD5E1] text-[#0F172A]">
                              {ev.processingResult.gatewayEntityId}
                            </span>
                          )}
                          {ev.processingResult?.gatewayStatus && (
                            <span className="text-[10px] uppercase font-semibold text-[#4F46E5]">
                              ({ev.processingResult.gatewayStatus})
                            </span>
                          )}
                        </div>
                        {ev.processingResult?.errorDescription && (
                          <p className="text-[10px] text-[#EF4444] mt-1 max-w-xs truncate">
                            {ev.processingResult.errorDescription}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedEvent(ev)}
                          className="h-7 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden p-4 space-y-3">
              {sortedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{ev.eventType}</p>
                      <p className="font-mono text-[11px] text-[#64748B] truncate">{ev.eventId}</p>
                    </div>
                    <AdminStatusBadge status={ev.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <AdminEnvironmentBadge gatewayMode={ev.gatewayMode} />
                    <span>{new Date(ev.receivedAt).toLocaleString()}</span>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-[#CBD5E1]">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedEvent(ev)}
                      className="h-7 px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      Inspect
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
                  fetchEvents(nextPage);
                }}
              />
            </div>
          </AdminPanel>
        )}
      </div>

      {/* Read-only Webhook Event Detail Drawer */}
      <AdminDetailPanel
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.eventType || 'Webhook Event'}
        subtitle={selectedEvent ? `Event ID: ${selectedEvent.eventId}` : ''}
        badge={
          selectedEvent ? (
            <div className="flex items-center gap-2">
              <AdminStatusBadge status={selectedEvent.status} />
              <AdminEnvironmentBadge gatewayMode={selectedEvent.gatewayMode} />
            </div>
          ) : null
        }
      >
        {selectedEvent && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1]">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Gateway</p>
                <p className="font-semibold text-[#0F172A] mt-0.5 capitalize">
                  {selectedEvent.gateway || 'Razorpay'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Received At</p>
                <p className="font-medium text-[#0F172A] mt-0.5">
                  {new Date(selectedEvent.receivedAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Processed At</p>
                <p className="font-medium text-[#0F172A] mt-0.5">
                  {selectedEvent.processedAt
                    ? new Date(selectedEvent.processedAt).toLocaleString()
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Entity Type</p>
                <p className="font-semibold text-[#0F172A] mt-0.5 capitalize">
                  {selectedEvent.processingResult?.entityType || 'unknown'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2">
              <p className="text-[10px] font-semibold uppercase text-[#64748B]">
                Sanitized Processing Result
              </p>
              {selectedEvent.processingResult?.gatewayEntityId && (
                <p className="font-mono text-[#0F172A]">
                  Entity Ref: {selectedEvent.processingResult.gatewayEntityId}
                </p>
              )}
              {selectedEvent.processingResult?.gatewayStatus && (
                <p className="text-[#4F46E5] font-semibold uppercase text-[11px]">
                  Gateway Status: {selectedEvent.processingResult.gatewayStatus}
                </p>
              )}
              {selectedEvent.processingResult?.errorDescription ? (
                <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444]">
                  {selectedEvent.processingResult.errorDescription}
                </div>
              ) : (
                <p className="text-[#64748B]">No processing error recorded.</p>
              )}
            </div>
          </div>
        )}
      </AdminDetailPanel>
    </AdminShell>
  );
};

export default AdminWebhooks;
