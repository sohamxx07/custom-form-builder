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
      <div className="space-y-5">
        <AdminPageHeader
          badge="Admin Console · Operational Monitor"
          title="Webhook Event Log"
          description="Monitor Razorpay gateway webhook deliveries, processing states, and sanitized entity references."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#4D766B]/12 border border-[#4D766B]/25 text-[11px] font-semibold text-[#4D766B]">
              <ShieldCheck className="h-3 w-3" />
              Sanitized Audit View
            </span>
          }
        />

        <div className="rounded-xl border border-[#4D766B]/25 bg-[#4D766B]/10 px-4 py-2.5 text-xs text-[#292720] flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#4D766B]" />
          <span className="text-[#68665F]">
            Only structural gateway metadata (<code className="text-[#292720] font-mono">eventId</code>,{' '}
            <code className="text-[#292720] font-mono">eventType</code>, entity reference, and processing result) is shown.
          </span>
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#68665F] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
          <AdminPanel contentClassName="p-4 sm:p-5 space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E7E3DA]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#68665F] border-b border-[#E7E3DA]">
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
                <tbody className="divide-y divide-[#E7E3DA]">
                  {sortedEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#F1EFE9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5 font-semibold text-[#292720]">{ev.eventType}</td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#68665F]">{ev.eventId}</td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={ev.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={ev.status} />
                      </td>
                      <td className="py-3 px-3.5 text-[#68665F] whitespace-nowrap">
                        {new Date(ev.receivedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3.5 text-[11px] text-[#68665F]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="capitalize font-medium text-[#292720]">
                            Entity: {ev.processingResult?.entityType || 'unknown'}
                          </span>
                          {ev.processingResult?.gatewayEntityId && (
                            <span className="font-mono text-[10px] bg-[#F7F5F0] px-2 py-0.5 rounded border border-[#E7E3DA] text-[#292720]">
                              {ev.processingResult.gatewayEntityId}
                            </span>
                          )}
                          {ev.processingResult?.gatewayStatus && (
                            <span className="text-[10px] uppercase font-semibold text-[#4D766B]">
                              ({ev.processingResult.gatewayStatus})
                            </span>
                          )}
                        </div>
                        {ev.processingResult?.errorDescription && (
                          <p className="text-[10px] text-[#C45C55] mt-1 max-w-xs truncate">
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
            <div className="md:hidden space-y-3">
              {sortedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#292720] truncate">{ev.eventType}</p>
                      <p className="font-mono text-[11px] text-[#68665F] truncate">{ev.eventId}</p>
                    </div>
                    <AdminStatusBadge status={ev.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#68665F]">
                    <AdminEnvironmentBadge gatewayMode={ev.gatewayMode} />
                    <span>{new Date(ev.receivedAt).toLocaleString()}</span>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-[#E7E3DA]">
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

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchEvents(nextPage);
              }}
            />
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F7F5F0] border border-[#E7E3DA]">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#68665F]">Gateway</p>
                <p className="font-semibold text-[#292720] mt-0.5 capitalize">
                  {selectedEvent.gateway || 'Razorpay'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#68665F]">Received At</p>
                <p className="font-medium text-[#292720] mt-0.5">
                  {new Date(selectedEvent.receivedAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#68665F]">Processed At</p>
                <p className="font-medium text-[#292720] mt-0.5">
                  {selectedEvent.processedAt
                    ? new Date(selectedEvent.processedAt).toLocaleString()
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#68665F]">Entity Type</p>
                <p className="font-semibold text-[#292720] mt-0.5 capitalize">
                  {selectedEvent.processingResult?.entityType || 'unknown'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] space-y-2">
              <p className="text-[10px] font-semibold uppercase text-[#68665F]">
                Sanitized Processing Result
              </p>
              {selectedEvent.processingResult?.gatewayEntityId && (
                <p className="font-mono text-[#292720]">
                  Entity Ref: {selectedEvent.processingResult.gatewayEntityId}
                </p>
              )}
              {selectedEvent.processingResult?.gatewayStatus && (
                <p className="text-[#4D766B] font-semibold uppercase text-[11px]">
                  Gateway Status: {selectedEvent.processingResult.gatewayStatus}
                </p>
              )}
              {selectedEvent.processingResult?.errorDescription ? (
                <div className="p-3 rounded-lg bg-[#C45C55]/10 border border-[#C45C55]/30 text-[#C45C55]">
                  {selectedEvent.processingResult.errorDescription}
                </div>
              ) : (
                <p className="text-[#68665F]">No processing error recorded.</p>
              )}
            </div>
          </div>
        )}
      </AdminDetailPanel>
    </AdminShell>
  );
};

export default AdminWebhooks;
