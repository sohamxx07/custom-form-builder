import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, TrendingUp, Calendar, CreditCard, Repeat, RefreshCw, ArrowRight, RotateCcw } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminStatCard,
  AdminStatusBadge,
  AdminLoadingState,
  AdminErrorState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const AdminRevenue = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load revenue breakdown.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const r = overview?.revenue || {};
  const p = overview?.payments || {};
  const recentTransactions = overview?.recentTransactions || [];

  return (
    <AdminShell
      title="Revenue Overview"
      subtitle="Database-backed revenue breakdown separating gross captured collections from refunded adjustments."
      actions={
        <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Revenue
        </Button>
      }
    >
      {loading && !overview ? (
        <AdminLoadingState label="Calculating verified revenue totals..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={loadData} />
      ) : (
        <>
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
              tone="indigo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Monthly Plan Revenue"
              value={r.formattedMonthlyRevenue || '₹0.00'}
              hint="Captured Pro Monthly payments"
              icon={Calendar}
              tone="indigo"
            />
            <AdminStatCard
              label="Yearly Plan Revenue"
              value={r.formattedYearlyRevenue || '₹0.00'}
              hint="Captured Pro Yearly payments"
              icon={Calendar}
              tone="blue"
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
              tone="blue"
            />
          </div>

          <Card className="border-[#E3DCFF] bg-white shadow-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-[#19164B]">
                  Recent Transactions
                </CardTitle>
                <CardDescription className="text-xs text-[#5E5B85]">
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
                <p className="py-8 text-center text-xs text-[#5E5B85]">No transactions recorded yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Receipt</th>
                        <th className="py-2.5 px-3 font-semibold">User</th>
                        <th className="py-2.5 px-3 font-semibold">Plan</th>
                        <th className="py-2.5 px-3 font-semibold">Method</th>
                        <th className="py-2.5 px-3 font-semibold">Amount</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EEFF]">
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#FAF9FF]/70">
                          <td className="py-2.5 px-3 font-mono font-semibold text-[#19164B]">{tx.receiptNumber}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#19164B]">{tx.user?.name || 'User'}</div>
                            <div className="text-[11px] text-[#5E5B85]">{tx.user?.email || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3 text-[#19164B]">{tx.planName}</td>
                          <td className="py-2.5 px-3"><AdminStatusBadge status={tx.billingMethod} /></td>
                          <td className="py-2.5 px-3 font-bold text-[#19164B]">{tx.formattedAmount}</td>
                          <td className="py-2.5 px-3"><AdminStatusBadge status={tx.status} /></td>
                          <td className="py-2.5 px-3 text-[#5E5B85]">{new Date(tx.createdAt).toLocaleDateString()}</td>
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
