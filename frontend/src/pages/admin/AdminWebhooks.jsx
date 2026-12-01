import React, { useEffect, useState } from 'react';
import { Search, Webhook, RefreshCw, ShieldCheck } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminStatusBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

const AdminWebhooks = () => {
  const [events, setEvents] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const fetchEvents = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getWebhookEvents({
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        eventType: typeFilter,
      });
      setEvents(data?.events || []);
      setEventTypes(data?.availableEventTypes || []);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load webhook events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(1);
    setPage(1);
  }, [statusFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchEvents(1);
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
      <div className="rounded-xl border border-[#DDD6FE] bg-[#FAF9FF] px-4 py-2.5 text-xs text-[#5428D8] flex items-center gap-2 font-medium">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          Only structural gateway metadata (`eventId`, `eventType`, entity reference, and processing result) is shown.
        </span>
      </div>

      <Card className="border-[#E3DCFF] bg-white shadow-card">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#8E8AB0] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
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
              className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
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
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-10 text-center space-y-2">
            <Webhook className="h-8 w-8 text-[#8E8AB0] mx-auto" />
            <p className="text-sm font-bold text-[#19164B]">No webhook events match these filters</p>
            <p className="text-xs text-[#5E5B85]">Adjust your status or event type filter to see recorded events.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Event Type</th>
                    <th className="py-3 px-3 font-semibold">Gateway Event ID</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Received Date</th>
                    <th className="py-3 px-3 font-semibold">Processing Result (Sanitized)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEFF]">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#FAF9FF]/70">
                      <td className="py-3 px-3 font-semibold text-[#19164B]">{ev.eventType}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#5E5B85]">{ev.eventId}</td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={ev.status} />
                      </td>
                      <td className="py-3 px-3 text-[#5E5B85] whitespace-nowrap">
                        {new Date(ev.receivedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[#5E5B85]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="capitalize font-medium text-[#19164B]">
                            Entity: {ev.processingResult?.entityType || 'unknown'}
                          </span>
                          {ev.processingResult?.gatewayEntityId && (
                            <span className="font-mono text-[10px] bg-[#F6F4FF] px-2 py-0.5 rounded border border-[#E3DCFF]">
                              {ev.processingResult.gatewayEntityId}
                            </span>
                          )}
                          {ev.processingResult?.gatewayStatus && (
                            <span className="text-[10px] uppercase font-semibold text-[#5428D8]">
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
