import React, { useEffect, useState } from 'react';
import { Search, CreditCard, RefreshCw, IndianRupee } from 'lucide-react';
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

const AdminPayments = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [intervalFilter, setIntervalFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const fetchPayments = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getPayments({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        billingMethod: methodFilter,
        interval: intervalFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setPayments(data?.payments || []);
      setSummary(data?.summary || null);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payment records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(1, scope);
    setPage(1);
  }, [statusFilter, methodFilter, intervalFilter, startDate, endDate, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPayments(1, scope);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setMethodFilter('all');
    setIntervalFilter('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <AdminShell
      title="Payment & Purchase Management"
      subtitle="Audit Manual and AutoPay transactions. Only verified captured payments contribute to collected revenue."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchPayments(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      {/* Filters Bar */}
      <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user, payment ID, order/sub ID, receipt..."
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
                aria-label="Filter by payment status"
              >
                <option value="all">All Statuses</option>
                <option value="captured">Successful (Captured)</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending (Created / Authorized)</option>
                <option value="refunded">Refunded</option>
              </select>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
                aria-label="Filter by billing method"
              >
                <option value="all">All Methods</option>
                <option value="manual">Manual Payments</option>
                <option value="autopay">AutoPay Payments</option>
              </select>

              <select
                value={intervalFilter}
                onChange={(e) => setIntervalFilter(e.target.value)}
                className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
                aria-label="Filter by plan interval"
              >
                <option value="all">Monthly &amp; Yearly</option>
                <option value="month">Monthly Plans</option>
                <option value="year">Yearly Plans</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#94A3B8] font-medium flex items-center gap-1.5">
                <span>From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded-lg border border-white/[0.08] px-2 text-xs text-white"
                />
              </label>
              <label className="text-[#94A3B8] font-medium flex items-center gap-1.5">
                <span>To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded-lg border border-white/[0.08] px-2 text-xs text-white"
                />
              </label>
              {(statusFilter !== 'all' || methodFilter !== 'all' || intervalFilter !== 'all' || startDate || endDate || search) && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs text-[#635BDB]">
                  Reset Filters
                </Button>
              )}
            </div>

            {summary && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Captured Revenue: {summary.formattedCapturedRevenue} ({summary.capturedCount} successful)
                </span>
                {summary.refundedAmountPaise > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#0B1120] border border-white/[0.08] text-white font-semibold">
                    Refunds: {summary.formattedRefundedAmount}
                  </span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {loading && payments.length === 0 ? (
        <AdminLoadingState label="Loading payment transactions..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => fetchPayments(page)} />
      ) : payments.length === 0 ? (
        <AdminEmptyState
          icon={CreditCard}
          title="No payment records match these filters"
          description="Adjust your status, method, interval, or date range criteria."
        />
      ) : (
        <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Receipt / Invoice Ref</th>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Plan</th>
                    <th className="py-3 px-3 font-semibold">Amount</th>
                    <th className="py-3 px-3 font-semibold">Payment / Order / Sub ID</th>
                    <th className="py-3 px-3 font-semibold">Method</th>
                    <th className="py-3 px-3 font-semibold">Environment</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]/70">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#0B1120] transition-colors">
                      <td className="py-3 px-3 font-mono font-semibold text-white">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{p.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#94A3B8]">{p.user?.email || 'Ã¢â‚¬â€'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{p.planName}</div>
                        <div className="text-[10px] text-[#94A3B8] capitalize">{p.billingInterval}ly</div>
                      </td>
                      <td className="py-3 px-3 font-bold text-white">
                        {p.formattedAmount} <span className="text-[10px] font-normal text-[#94A3B8]">{p.currency}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[10px] text-[#94A3B8] space-y-0.5">
                        <div>Pay: {p.razorpayPaymentId || 'Ã¢â‚¬â€'}</div>
                        {p.razorpayOrderId && <div>Ord: {p.razorpayOrderId}</div>}
                        {p.razorpaySubscriptionId && <div>Sub: {p.razorpaySubscriptionId}</div>}
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={p.billingMethod} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminEnvironmentBadge gatewayMode={p.gatewayMode} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={p.status} />
                        {p.failureReason && (
                          <p className="text-[10px] text-rose-600 mt-1 max-w-[180px] truncate" title={p.failureReason}>
                            {p.failureReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8] whitespace-nowrap">
                        {new Date(p.capturedAt || p.createdAt).toLocaleDateString()}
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
                fetchPayments(nextPage);
              }}
            />
          </CardContent>
        </Card>
      )}
    </AdminShell>
  );
};

export default AdminPayments;
