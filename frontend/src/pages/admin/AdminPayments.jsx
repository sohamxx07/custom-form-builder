import React, { useEffect, useState } from 'react';
import { Search, CreditCard, RefreshCw, IndianRupee } from 'lucide-react';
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

const AdminPayments = () => {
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

  const fetchPayments = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getPayments({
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
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payment records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(1);
    setPage(1);
  }, [statusFilter, methodFilter, intervalFilter, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPayments(1);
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
      <Card className="border-[#E3DCFF] bg-white shadow-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#8E8AB0] absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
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
                className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
                aria-label="Filter by billing method"
              >
                <option value="all">All Methods</option>
                <option value="manual">Manual Payments</option>
                <option value="autopay">AutoPay Payments</option>
              </select>

              <select
                value={intervalFilter}
                onChange={(e) => setIntervalFilter(e.target.value)}
                className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
                aria-label="Filter by plan interval"
              >
                <option value="all">Monthly &amp; Yearly</option>
                <option value="month">Monthly Plans</option>
                <option value="year">Yearly Plans</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1EEFF] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#5E5B85] font-medium flex items-center gap-1.5">
                <span>From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#DDD6FE] px-2 text-xs text-[#19164B]"
                />
              </label>
              <label className="text-[#5E5B85] font-medium flex items-center gap-1.5">
                <span>To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#DDD6FE] px-2 text-xs text-[#19164B]"
                />
              </label>
              {(statusFilter !== 'all' || methodFilter !== 'all' || intervalFilter !== 'all' || startDate || endDate || search) && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs text-[#5428D8]">
                  Reset Filters
                </Button>
              )}
            </div>

            {summary && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#ECFDF5] border border-[#16A36A]/25 text-[#16A36A] font-bold">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Captured Revenue: {summary.formattedCapturedRevenue} ({summary.capturedCount} successful)
                </span>
                {summary.refundedAmountPaise > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 font-semibold">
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
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-10 text-center space-y-2">
            <CreditCard className="h-8 w-8 text-[#8E8AB0] mx-auto" />
            <p className="text-sm font-bold text-[#19164B]">No payment records match these filters</p>
            <p className="text-xs text-[#5E5B85]">Adjust your status, method, interval, or date range criteria.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Receipt / Invoice Ref</th>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Plan</th>
                    <th className="py-3 px-3 font-semibold">Amount</th>
                    <th className="py-3 px-3 font-semibold">Payment / Order / Sub ID</th>
                    <th className="py-3 px-3 font-semibold">Method</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEFF]">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF9FF]/70">
                      <td className="py-3 px-3 font-mono font-semibold text-[#19164B]">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#19164B]">{p.user?.name || 'User'}</div>
                        <div className="text-[11px] text-[#5E5B85]">{p.user?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#19164B]">{p.planName}</div>
                        <div className="text-[10px] text-[#5E5B85] capitalize">{p.billingInterval}ly</div>
                      </td>
                      <td className="py-3 px-3 font-bold text-[#19164B]">
                        {p.formattedAmount} <span className="text-[10px] font-normal text-[#5E5B85]">{p.currency}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[10px] text-[#5E5B85] space-y-0.5">
                        <div>Pay: {p.razorpayPaymentId || '—'}</div>
                        {p.razorpayOrderId && <div>Ord: {p.razorpayOrderId}</div>}
                        {p.razorpaySubscriptionId && <div>Sub: {p.razorpaySubscriptionId}</div>}
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={p.billingMethod} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={p.status} />
                        {p.failureReason && (
                          <p className="text-[10px] text-rose-600 mt-1 max-w-[180px] truncate" title={p.failureReason}>
                            {p.failureReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#5E5B85] whitespace-nowrap">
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
