import React, { useEffect, useState } from 'react';
import { Search, CreditCard, RefreshCw, IndianRupee } from 'lucide-react';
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
      <div className="space-y-5">
        <AdminPageHeader
          badge="Admin Console · Payments"
          title="Payment Ledger &amp; Verification"
          description="Inspect captured, failed, pending, and refunded transactions across Manual and AutoPay billing channels."
          scopeNotice={
            summary ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#368467]/12 border border-[#368467]/25 text-[11px] font-mono font-semibold text-[#368467]">
                <IndianRupee className="h-3 w-3" />
                Captured: {summary.formattedCapturedRevenue} ({summary.capturedCount})
              </span>
            ) : null
          }
        />

        {/* Filters Bar */}
        <div className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#68665F] absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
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
                className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
                aria-label="Filter by billing method"
              >
                <option value="all">All Methods</option>
                <option value="manual">Manual Payments</option>
                <option value="autopay">AutoPay Payments</option>
              </select>

              <select
                value={intervalFilter}
                onChange={(e) => setIntervalFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-3 text-xs font-medium text-[#292720] focus:outline-none focus:border-[#4D766B]"
                aria-label="Filter by plan interval"
              >
                <option value="all">Monthly &amp; Yearly</option>
                <option value="month">Monthly Plans</option>
                <option value="year">Yearly Plans</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E3DA] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#68665F] font-medium flex items-center gap-1.5">
                <span>From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-2 text-xs text-[#292720] focus:outline-none focus:border-[#4D766B]"
                />
              </label>
              <label className="text-[#68665F] font-medium flex items-center gap-1.5">
                <span>To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] px-2 text-xs text-[#292720] focus:outline-none focus:border-[#4D766B]"
                />
              </label>
              {(statusFilter !== 'all' || methodFilter !== 'all' || intervalFilter !== 'all' || startDate || endDate || search) && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs text-[#4D766B]">
                  Reset Filters
                </Button>
              )}
            </div>

            {summary && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#368467]/10 border border-[#368467]/25 text-[#368467] font-mono font-semibold">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Captured Revenue: {summary.formattedCapturedRevenue} ({summary.capturedCount} successful)
                </span>
                {summary.refundedAmountPaise > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#C45C55]/10 border border-[#C45C55]/25 text-[#C45C55] font-mono font-semibold">
                    Refunds: {summary.formattedRefundedAmount}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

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
          <AdminPanel contentClassName="p-4 sm:p-5 space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E7E3DA]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#68665F] border-b border-[#E7E3DA]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Receipt / Invoice Ref</th>
                    <th className="py-3 px-3.5 font-semibold">User</th>
                    <th className="py-3 px-3.5 font-semibold">Plan</th>
                    <th className="py-3 px-3.5 font-semibold">Amount</th>
                    <th className="py-3 px-3.5 font-semibold">Payment / Order / Sub ID</th>
                    <th className="py-3 px-3.5 font-semibold">Method</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Status</th>
                    <th className="py-3 px-3.5 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E3DA]">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F1EFE9]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5 font-mono font-semibold text-[#292720]">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#292720]">{p.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#68665F]">{p.user?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-[#292720]">{p.planName}</div>
                        <div className="text-[10px] text-[#68665F] capitalize">{p.billingInterval}ly</div>
                      </td>
                      <td className="py-3 px-3.5 font-mono font-bold text-[#292720] tabular-nums">
                        {p.formattedAmount}{' '}
                        <span className="text-[10px] font-normal text-[#68665F]">{p.currency}</span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[10px] text-[#68665F] space-y-0.5">
                        <div>Pay: {p.razorpayPaymentId || '—'}</div>
                        {p.razorpayOrderId && <div>Ord: {p.razorpayOrderId}</div>}
                        {p.razorpaySubscriptionId && <div>Sub: {p.razorpaySubscriptionId}</div>}
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={p.billingMethod} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={p.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminStatusBadge status={p.status} />
                        {p.failureReason && (
                          <p className="text-[10px] text-[#C45C55] mt-1 max-w-[180px] truncate" title={p.failureReason}>
                            {p.failureReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-[#68665F] whitespace-nowrap">
                        {new Date(p.capturedAt || p.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-semibold text-[#292720] truncate">{p.receiptNumber}</p>
                      <p className="text-[11px] text-[#68665F] truncate">
                        {p.user?.name || 'User'} · {p.planName}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#292720] shrink-0">
                      {p.formattedAmount}
                    </span>
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5">
                    <AdminStatusBadge status={p.status} />
                    <AdminStatusBadge status={p.billingMethod} />
                    <AdminEnvironmentBadge gatewayMode={p.gatewayMode} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E7E3DA] text-[11px] text-[#68665F]">
                    <span className="font-mono truncate">{p.razorpayPaymentId || '—'}</span>
                    <span className="shrink-0">{new Date(p.capturedAt || p.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchPayments(nextPage);
              }}
            />
          </AdminPanel>
        )}
      </div>
    </AdminShell>
  );
};

export default AdminPayments;
