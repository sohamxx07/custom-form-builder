import React, { useEffect, useState } from 'react';
import { Search, Repeat, RefreshCw } from 'lucide-react';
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

const AdminSubscriptions = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [subscriptions, setSubscriptions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('pro_only');
  const [page, setPage] = useState(1);

  const fetchSubscriptions = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getSubscriptions({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        billingMethod: methodFilter,
        planCode: planFilter,
      });
      setSubscriptions(data?.subscriptions || []);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load subscriptions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions(1, scope);
    setPage(1);
  }, [statusFilter, methodFilter, planFilter, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSubscriptions(1, scope);
  };

  return (
    <AdminShell
      title="Subscription Management"
      subtitle="Read-only inspection of Pro & baseline subscriptions, billing methods, periods, cancellations, and gateway IDs."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchSubscriptions(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email, or Gateway sub ID..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by plan"
            >
              <option value="pro_only">Pro Subscriptions Only</option>
              <option value="all">All (Including Free)</option>
              <option value="pro_monthly">Pro Monthly</option>
              <option value="pro_yearly">Pro Yearly</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
              <option value="past_due">Past Due</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by billing method"
            >
              <option value="all">All Methods</option>
              <option value="manual">Manual</option>
              <option value="autopay">AutoPay</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {loading && subscriptions.length === 0 ? (
        <AdminLoadingState label="Loading subscriptions..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => fetchSubscriptions(page)} />
      ) : subscriptions.length === 0 ? (
        <AdminEmptyState
          icon={Repeat}
          title="No subscriptions match these filters"
          description="Clear or broaden your status and plan filters to view more records."
        />
      ) : (
        <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Plan &amp; Interval</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Billing Method</th>
                    <th className="py-3 px-3 font-semibold">Environment</th>
                    <th className="py-3 px-3 font-semibold">Started</th>
                    <th className="py-3 px-3 font-semibold">Current Period End</th>
                    <th className="py-3 px-3 font-semibold">Cancellation / Expiry</th>
                    <th className="py-3 px-3 font-semibold">Gateway Sub ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#0B1120] transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{sub.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#94A3B8]">{sub.user?.email || 'Ã¢â‚¬â€'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{sub.planName}</div>
                        <div className="text-[11px] text-[#94A3B8] capitalize">{sub.billingInterval}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1 items-start">
                          <AdminStatusBadge status={sub.effectiveStatus} />
                          {sub.inGracePeriod && (
                            <span className="text-[10px] font-semibold text-amber-700">In 72h Grace</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={sub.billingMethod} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminEnvironmentBadge gatewayMode={sub.gatewayMode} />
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8]">
                        {sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toLocaleDateString() : 'Ã¢â‚¬â€'}
                      </td>
                      <td className="py-3 px-3 text-white font-medium">
                        {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[#94A3B8]">
                        {sub.cancelAtPeriodEnd
                          ? 'Scheduled at cycle end'
                          : sub.cancelledAt
                          ? `Cancelled ${new Date(sub.cancelledAt).toLocaleDateString()}`
                          : sub.effectiveStatus === 'expired'
                          ? 'Access expired'
                          : 'Ã¢â‚¬â€'}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#94A3B8]">
                        {sub.razorpaySubscriptionId || 'Ã¢â‚¬â€'}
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
                fetchSubscriptions(nextPage);
              }}
            />
          </CardContent>
        </Card>
      )}
    </AdminShell>
  );
};

export default AdminSubscriptions;
