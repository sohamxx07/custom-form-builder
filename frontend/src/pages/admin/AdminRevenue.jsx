import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  Calendar,
  CreditCard,
  Repeat,
  RefreshCw,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminPageHeader,
  AdminStatCard,
  AdminPanel,
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminLoadingState,
  AdminErrorState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';

const AdminRevenue = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getOverview({ scope: targetScope });
      setOverview(data);
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load revenue breakdown.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(scope);
  }, [scope]);

  const r = overview?.revenue || {};
  const p = overview?.payments || {};
  const recentTransactions = overview?.recentTransactions || [];

  const scopeLabel =
    scope === 'live'
      ? 'Live Production Only'
      : scope === 'test'
      ? 'Test & Synthetic'
      : 'All Combined Audit';

  const scopeBadgeColor =
    scope === 'live'
      ? 'bg-[#10B981]/12 text-[#10B981] border-[#10B981]/30'
      : scope === 'test'
      ? 'bg-[#F59E0B]/12 text-[#F59E0B] border-[#F59E0B]/30'
      : 'bg-[#4F46E5]/12 text-[#4F46E5] border-[#4F46E5]/30';

  return (
    <AdminShell
      title="Revenue Overview"
      subtitle={`Scoped captured vs refunded collections (${scopeLabel}).`}
      actions={
        <Button variant="outline" size="sm" onClick={() => loadData(scope)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Revenue
        </Button>
      }
    >
      {loading && !overview ? (
        <AdminLoadingState label="Calculating verified revenue totals..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => loadData(scope)} />
      ) : (
        <div className="space-y-6 cf-enter">
          <AdminPageHeader
            badge="Admin Console · Financial Ledger"
            title="Revenue Analytics &amp; Reconciliation"
            description="Verified financial totals separating Gross Collected Revenue, Refunds, Net Revenue, and billing channels."
            scopeNotice={
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${scopeBadgeColor}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Scope: {scopeLabel}
              </span>
            }
            actions={
              <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                <Link to="/admin/payments">
                  <span>Filter Full Payment Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            }
          />

          {scope !== 'live' && (
            <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-3 flex items-start gap-3 text-xs text-[#0F172A]">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <p className="text-[#64748B] leading-relaxed">
                <strong className="text-[#F59E0B]">
                  {scope === 'test'
                    ? 'Test & Synthetic Revenue View:'
                    : 'Combined Audit View (Non-Production Included):'}
                </strong>{' '}
                {scope === 'test'
                  ? 'These totals reflect Razorpay Test Mode and synthetic records only. They are strictly isolated from Live Production revenue.'
                  : 'All Data mode is an audit view combining Live, Test/Synthetic, and Unclassified records. Do not report this view as live customer revenue.'}
              </p>
            </div>
          )}

          {/* Primary Financial Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AdminStatCard
              label="Total Gross Collected Revenue"
              value={r.formattedGrossCollected || '₹0.00'}
              hint={`${p.totalSuccessfulPayments ?? 0} verified captured payments`}
              icon={IndianRupee}
              tone="emerald"
            />
            <AdminStatCard
              label="Refunded Payments (Adjustment)"
              value={r.formattedRefundedAmount || '₹0.00'}
              hint={`${p.totalRefundedPayments ?? 0} refunded transactions excluded from gross`}
              icon={RotateCcw}
              tone="rose"
            />
            <AdminStatCard
              label="Net Collected Revenue"
              value={r.formattedNetRevenue || '₹0.00'}
              hint="Gross captured minus recorded refunds"
              icon={TrendingUp}
              tone="blue"
            />
          </div>

          {/* Breakdown by Interval & Billing Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Monthly Plan Revenue"
              value={r.formattedMonthlyRevenue || '₹0.00'}
              hint="Captured Pro Monthly payments"
              icon={Calendar}
              tone="blue"
            />
            <AdminStatCard
              label="Yearly Plan Revenue"
              value={r.formattedYearlyRevenue || '₹0.00'}
              hint="Captured Pro Yearly payments"
              icon={Calendar}
              tone="cyan"
            />
            <AdminStatCard
              label="Manual Renewal Revenue"
              value={r.formattedManualRevenue || '₹0.00'}
              hint={`${p.manualRenewalPurchases ?? 0} verified manual orders`}
              icon={CreditCard}
              tone="emerald"
            />
            <AdminStatCard
              label="AutoPay Revenue"
              value={r.formattedAutopayRevenue || '₹0.00'}
              hint={`${p.autopayCapturedPayments ?? 0} captured recurring payments`}
              icon={Repeat}
              tone="cyan"
            />
          </div>

          <AdminPanel
            title="Recent Transactions"
            description="Latest payments ordered chronologically. Pending and failed charges are never counted toward collected revenue."
            contentClassName={recentTransactions.length > 0 ? 'p-0' : 'p-5'}
            actions={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link to="/admin/payments">
                  <span>Filter Full Payment Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            }
          >
            {recentTransactions.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B]">
                {scope === 'live'
                  ? 'No verified live production transactions recorded yet.'
                  : 'No transactions recorded in this scope yet.'}
              </p>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#CBD5E1]">
                      <tr>
                        <th className="py-2.5 px-3.5 font-semibold">Receipt</th>
                        <th className="py-2.5 px-3.5 font-semibold">User</th>
                        <th className="py-2.5 px-3.5 font-semibold">Plan</th>
                        <th className="py-2.5 px-3.5 font-semibold">Method</th>
                        <th className="py-2.5 px-3.5 font-semibold">Environment</th>
                        <th className="py-2.5 px-3.5 font-semibold">Amount</th>
                        <th className="py-2.5 px-3.5 font-semibold">Status</th>
                        <th className="py-2.5 px-3.5 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#CBD5E1]">
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                          <td className="py-2.5 px-3.5 font-mono font-semibold text-[#0F172A]">{tx.receiptNumber}</td>
                          <td className="py-2.5 px-3.5">
                            <div className="font-medium text-[#0F172A]">{tx.user?.name || 'User'}</div>
                            <div className="text-[11px] text-[#64748B]">{tx.user?.email || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3.5 text-[#0F172A]">{tx.planName}</td>
                          <td className="py-2.5 px-3.5"><AdminStatusBadge status={tx.billingMethod} /></td>
                          <td className="py-2.5 px-3.5"><AdminEnvironmentBadge gatewayMode={tx.gatewayMode} /></td>
                          <td className="py-2.5 px-3.5 font-mono font-bold text-[#0F172A] tabular-nums">{tx.formattedAmount}</td>
                          <td className="py-2.5 px-3.5"><AdminStatusBadge status={tx.status} /></td>
                          <td className="py-2.5 px-3.5 text-[#64748B]">{new Date(tx.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden p-4 space-y-3">
                  {recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono font-semibold text-[#0F172A] truncate">{tx.receiptNumber}</p>
                          <p className="text-[11px] text-[#64748B] truncate">{tx.user?.name || 'User'} · {tx.planName}</p>
                        </div>
                        <span className="font-mono font-bold text-[#0F172A] shrink-0">{tx.formattedAmount}</span>
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5">
                        <AdminStatusBadge status={tx.status} />
                        <AdminStatusBadge status={tx.billingMethod} />
                        <AdminEnvironmentBadge gatewayMode={tx.gatewayMode} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </AdminPanel>
        </div>
      )}
    </AdminShell>
  );
};

export default AdminRevenue;
