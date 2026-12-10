import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, TrendingUp, Calendar, CreditCard, Repeat, RefreshCw, ArrowRight, RotateCcw } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminStatCard,
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminLoadingState,
  AdminErrorState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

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

  return (
    <AdminShell
      title="Revenue Overview"
      subtitle={`Scoped captured vs refunded collections (${scope === 'live' ? 'Live Production Only' : scope === 'test' ? 'Test & Synthetic' : 'All Combined Audit'}).`}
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
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AdminStatCard
              label="Total Gross Collected Revenue"
              value={r.formattedGrossCollected || 'Ã¢â€šÂ¹0.00'}
              hint={`${p.totalSuccessfulPayments ?? 0} verified captured payments`}
              icon={IndianRupee}
              tone="emerald"
            />
            <AdminStatCard
              label="Refunded Payments (Adjustment)"
              value={r.formattedRefundedAmount || 'Ã¢â€šÂ¹0.00'}
              hint={`${p.totalRefundedPayments ?? 0} refunded transactions excluded from gross`}
              icon={RotateCcw}
              tone="rose"
            />
            <AdminStatCard
              label="Net Collected Revenue"
              value={r.formattedNetRevenue || 'Ã¢â€šÂ¹0.00'}
              hint="Gross captured minus recorded refunds"
              icon={TrendingUp}
              tone="indigo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Monthly Plan Revenue"
              value={r.formattedMonthlyRevenue || 'Ã¢â€šÂ¹0.00'}
              hint="Captured Pro Monthly payments"
              icon={Calendar}
              tone="indigo"
            />
            <AdminStatCard
              label="Yearly Plan Revenue"
              value={r.formattedYearlyRevenue || 'Ã¢â€šÂ¹0.00'}
              hint="Captured Pro Yearly payments"
              icon={Calendar}
              tone="cyan"
            />
            <AdminStatCard
              label="Manual Renewal Revenue"
              value={r.formattedManualRevenue || 'Ã¢â€šÂ¹0.00'}
              hint={`${p.manualRenewalPurchases ?? 0} verified manual orders`}
              icon={CreditCard}
              tone="emerald"
            />
            <AdminStatCard
              label="AutoPay Revenue"
              value={r.formattedAutopayRevenue || 'Ã¢â€šÂ¹0.00'}
              hint={`${p.autopayCapturedPayments ?? 0} captured recurring payments`}
              icon={Repeat}
              tone="cyan"
            />
          </div>

          <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-white">
                  Recent Transactions
                </CardTitle>
                <CardDescription className="text-xs text-[#94A3B8]">
                  Latest payments ordered chronologically. Pending and failed charges are never counted toward collected revenue.
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" className="h-8 text-xs self-start sm:self-auto">
                <Link to="/admin/payments">
                  <span>Filter Full Payment Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              {recentTransactions.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#94A3B8]">
                  {scope === 'live'
                    ? 'No verified live production transactions recorded yet.'
                    : 'No transactions recorded in this scope yet.'}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Receipt</th>
                        <th className="py-2.5 px-3 font-semibold">User</th>
                        <th className="py-2.5 px-3 font-semibold">Plan</th>
                        <th className="py-2.5 px-3 font-semibold">Method</th>
                        <th className="py-2.5 px-3 font-semibold">Environment</th>
                        <th className="py-2.5 px-3 font-semibold">Amount</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.08]/70">
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#0B1120]/80">
                          <td className="py-2.5 px-3 font-mono font-semibold text-white">{tx.receiptNumber}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-white">{tx.user?.name || 'User'}</div>
                            <div className="text-[11px] text-[#94A3B8]">{tx.user?.email || 'Ã¢â‚¬â€'}</div>
                          </td>
                          <td className="py-2.5 px-3 text-white">{tx.planName}</td>
                          <td className="py-2.5 px-3"><AdminStatusBadge status={tx.billingMethod} /></td>
                          <td className="py-2.5 px-3"><AdminEnvironmentBadge gatewayMode={tx.gatewayMode} /></td>
                          <td className="py-2.5 px-3 font-bold text-white tabular-nums">{tx.formattedAmount}</td>
                          <td className="py-2.5 px-3"><AdminStatusBadge status={tx.status} /></td>
                          <td className="py-2.5 px-3 text-[#94A3B8]">{new Date(tx.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </AdminShell>
  );
};

export default AdminRevenue;
