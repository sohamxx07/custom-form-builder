import React, { useEffect, useState } from 'react';
import { Search, Repeat, RefreshCw, ShieldCheck } from 'lucide-react';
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
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
      <div className="space-y-5">
        <AdminPageHeader
          badge="Admin Console · Subscriptions"
          title="Subscription Lifecycle &amp; Entitlements"
          description="Monitor active, expired, cancelled, and past-due subscriptions across Manual one-time passes and AutoPay mandates."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D97757]/12 border border-[#D97757]/25 text-[11px] font-semibold text-[#D97757]">
              <ShieldCheck className="h-3 w-3" />
              72h AutoPay-Only Grace Policy
            </span>
          }
        />

        {/* Filters */}
        <div className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#68665F] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
              className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
              aria-label="Filter by billing method"
            >
              <option value="all">All Methods</option>
              <option value="manual">Manual (One-Time)</option>
              <option value="autopay">AutoPay (Recurring)</option>
            </select>
          </div>
        </div>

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
          <AdminPanel contentClassName="p-4 sm:p-5 space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E7E3DA]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#68665F] border-b border-[#E7E3DA]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">User</th>
                    <th className="py-3 px-3.5 font-semibold">Plan &amp; Interval</th>
                    <th className="py-3 px-3.5 font-semibold">Status</th>
                    <th className="py-3 px-3.5 font-semibold">Billing Method</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Started</th>
                    <th className="py-3 px-3.5 font-semibold">Access Until</th>
                    <th className="py-3 px-3.5 font-semibold">Lifecycle Note</th>
                    <th className="py-3 px-3.5 font-semibold">Gateway Sub ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E3DA]">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#F1EFE9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#292720]">{sub.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#68665F]">{sub.user?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#292720]">{sub.planName}</div>
                        <div className="text-[11px] text-[#68665F] capitalize">{sub.billingInterval}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-col gap-1 items-start">
                          <AdminStatusBadge status={sub.effectiveStatus} />
                          {sub.inGracePeriod && (
                            <span className="text-[10px] font-semibold text-[#B98137]">In 72h Grace</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={sub.billingMethod} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={sub.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5 text-[#68665F]">
                        {sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-[#292720] font-medium">
                        {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="py-3 px-3.5 text-[11px] text-[#68665F]">
                        {sub.cancelAtPeriodEnd
                          ? 'Scheduled at cycle end'
                          : sub.cancelledAt
                          ? `Cancelled ${new Date(sub.cancelledAt).toLocaleDateString()}`
                          : sub.effectiveStatus === 'expired'
                          ? 'Access expired'
                          : '—'}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#68665F]">
                        {sub.razorpaySubscriptionId || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#292720] truncate">{sub.user?.name || 'User'}</p>
                      <p className="text-[11px] text-[#68665F] truncate">{sub.user?.email || '—'}</p>
                    </div>
                    <AdminEnvironmentBadge gatewayMode={sub.gatewayMode} />
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="font-semibold text-[#292720] mr-1">{sub.planName}</span>
                    <AdminStatusBadge status={sub.effectiveStatus} />
                    <AdminStatusBadge status={sub.billingMethod} />
                    {sub.inGracePeriod && (
                      <span className="text-[10px] font-semibold text-[#B98137]">In 72h Grace</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E7E3DA] text-[11px] text-[#68665F]">
                    <span>
                      Access until:{' '}
                      <strong className="text-[#292720]">
                        {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                      </strong>
                    </span>
                    <span className="font-mono">{sub.razorpaySubscriptionId || 'One-Time'}</span>
                  </div>
                </div>
              ))}
            </div>

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchSubscriptions(nextPage);
              }}
            />
          </AdminPanel>
        )}
      </div>
    </AdminShell>
  );
};

export default AdminSubscriptions;
