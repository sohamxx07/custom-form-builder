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
      <div className="space-y-5 cf-enter">
        <AdminPageHeader
          badge="Admin Console · Subscriptions"
          title="Subscription Lifecycle &amp; Entitlements"
          description="Monitor active, expired, cancelled, and past-due subscriptions across Manual one-time passes and AutoPay mandates."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#4F46E5]/12 border border-[#4F46E5]/25 text-[11px] font-semibold text-[#4F46E5]">
              <ShieldCheck className="h-3 w-3" />
              72h AutoPay-Only Grace Policy
            </span>
          }
        />

        {/* Filters */}
        <div className="rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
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
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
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
              className="h-9 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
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
          <AdminPanel contentClassName="p-0">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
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
                <tbody className="divide-y divide-[#CBD5E1]">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#0F172A]">{sub.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#64748B]">{sub.user?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#0F172A]">{sub.planName}</div>
                        <div className="text-[11px] text-[#64748B] capitalize">{sub.billingInterval}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-col gap-1 items-start">
                          <AdminStatusBadge status={sub.effectiveStatus} />
                          {sub.inGracePeriod && (
                            <span className="text-[10px] font-semibold text-[#F59E0B]">In 72h Grace</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={sub.billingMethod} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={sub.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5 text-[#64748B]">
                        {sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-[#0F172A] font-medium">
                        {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="py-3 px-3.5 text-[11px] text-[#64748B]">
                        {sub.cancelAtPeriodEnd
                          ? 'Scheduled at cycle end'
                          : sub.cancelledAt
                          ? `Cancelled ${new Date(sub.cancelledAt).toLocaleDateString()}`
                          : sub.effectiveStatus === 'expired'
                          ? 'Access expired'
                          : '—'}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#64748B]">
                        {sub.razorpaySubscriptionId || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden p-4 space-y-3">
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{sub.user?.name || 'User'}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{sub.user?.email || '—'}</p>
                    </div>
                    <AdminEnvironmentBadge gatewayMode={sub.gatewayMode} />
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="font-semibold text-[#0F172A] mr-1">{sub.planName}</span>
                    <AdminStatusBadge status={sub.effectiveStatus} />
                    <AdminStatusBadge status={sub.billingMethod} />
                    {sub.inGracePeriod && (
                      <span className="text-[10px] font-semibold text-[#F59E0B]">In 72h Grace</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#CBD5E1] text-[11px] text-[#64748B]">
                    <span>
                      Access until:{' '}
                      <strong className="text-[#0F172A]">
                        {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                      </strong>
                    </span>
                    <span className="font-mono">{sub.razorpaySubscriptionId || 'One-Time'}</span>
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
                  fetchSubscriptions(nextPage);
                }}
              />
            </div>
          </AdminPanel>
        )}
      </div>
    </AdminShell>
  );
};

export default AdminSubscriptions;
