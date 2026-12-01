import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  IndianRupee,
  Repeat,
  RefreshCw,
  ArrowRight,
  Webhook,
} from 'lucide-react';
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

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Super Admin overview statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const u = overview?.users || {};
  const s = overview?.subscriptions || {};
  const p = overview?.payments || {};
  const r = overview?.revenue || {};
  const w = overview?.webhooks || {};
  const recentTransactions = overview?.recentTransactions || [];

  return (
    <AdminShell
      title="Super Admin Dashboard"
      subtitle="Live database-backed users, subscriptions, verified revenue, and billing telemetry."
      actions={
        <Button variant="outline" size="sm" onClick={loadOverview} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </Button>
      }
    >
      {loading && !overview ? (
        <AdminLoadingState label="Computing database statistics..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={loadOverview} />
      ) : (
        <>
          {/* User Metrics */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
              Accounts &amp; Plans
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <AdminStatCard
                label="Total Registered Users"
                value={u.totalUsers ?? 0}
                hint={`${u.superAdminCount ?? 0} super admin account(s)`}
                icon={Users}
                tone="indigo"
              />
              <AdminStatCard
                label="Total Free Users"
                value={u.totalFreeUsers ?? 0}
                hint="Effective Free tier accounts"
                icon={Users}
                tone="blue"
              />
              <AdminStatCard
                label="Total Pro Subscribers"
                value={u.totalProSubscribers ?? 0}
                hint="Currently active Pro entitlements"
                icon={Sparkles}
                tone="emerald"
              />
              <AdminStatCard
                label="Webhook Events"
                value={w.total ?? 0}
                hint={`${w.processed ?? 0} processed · ${w.failed ?? 0} failed`}
                icon={Webhook}
                tone="indigo"
              />
            </div>
          </section>

          {/* Subscription Lifecycle Metrics */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
              Pro Subscription Lifecycle
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <AdminStatCard
                label="Active Subscriptions"
                value={s.activeSubscriptions ?? 0}
                hint="Active Pro periods"
                icon={CheckCircle2}
                tone="emerald"
              />
              <AdminStatCard
                label="Expired Subscriptions"
                value={s.expiredSubscriptions ?? 0}
                hint="Past validity window"
                icon={Clock}
                tone="amber"
              />
              <AdminStatCard
                label="Cancelled Subscriptions"
                value={s.cancelledSubscriptions ?? 0}
                hint="Cancelled Pro terms"
                icon={XCircle}
                tone="rose"
              />
              <AdminStatCard
                label="Manual Renewal Purchases"
                value={p.manualRenewalPurchases ?? 0}
                hint="Verified captured Manual checkouts"
                icon={CreditCard}
                tone="indigo"
              />
              <AdminStatCard
                label="AutoPay Subscriptions"
                value={s.autopaySubscriptions ?? 0}
                hint="Recurring mandate records"
                icon={Repeat}
                tone="blue"
              />
            </div>
          </section>

          {/* Payments & Verified Revenue Summary */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
              Verified Payments &amp; Revenue
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <AdminStatCard
                label="Total Successful Payments"
                value={p.totalSuccessfulPayments ?? 0}
                hint={`${p.totalFailedPayments ?? 0} failed · ${p.totalPendingPayments ?? 0} pending excluded`}
                icon={CheckCircle2}
                tone="emerald"
              />
              <AdminStatCard
                label="Gross Collected Revenue"
                value={r.formattedGrossCollected || '₹0.00'}
                hint="Verified captured payments only"
                icon={IndianRupee}
                tone="emerald"
              />
              <AdminStatCard
                label="Refunded Adjustments"
                value={r.formattedRefundedAmount || '₹0.00'}
                hint={`${p.totalRefundedPayments ?? 0} refunded transactions`}
                icon={XCircle}
                tone="rose"
              />
              <AdminStatCard
                label="Net Collected Revenue"
                value={r.formattedNetRevenue || '₹0.00'}
                hint={`Manual ${r.formattedManualRevenue || '₹0.00'} · AutoPay ${r.formattedAutopayRevenue || '₹0.00'}`}
                icon={IndianRupee}
                tone="indigo"
              />
            </div>
          </section>

          {/* Recent Verified Transactions */}
          <Card className="border-[#E3DCFF] bg-white shadow-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-[#19164B]">
                  Recent Transactions
                </CardTitle>
                <CardDescription className="text-xs text-[#5E5B85]">
                  Latest recorded subscription payments across Manual and AutoPay channels.
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" className="h-8 text-xs self-start sm:self-auto">
                <Link to="/admin/payments">
                  <span>View All Payments</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              {recentTransactions.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#5E5B85]">
                  No transactions recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Receipt / Gateway ID</th>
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
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#19164B]">{tx.receiptNumber}</div>
                            <div className="text-[10px] font-mono text-[#5E5B85]">
                              {tx.razorpayPaymentId || `REF-${tx.id}`}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#19164B]">{tx.user?.name || 'User'}</div>
                            <div className="text-[11px] text-[#5E5B85]">{tx.user?.email || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#19164B]">{tx.planName}</td>
                          <td className="py-2.5 px-3">
                            <AdminStatusBadge status={tx.billingMethod} />
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#19164B]">{tx.formattedAmount}</td>
                          <td className="py-2.5 px-3">
                            <AdminStatusBadge status={tx.status} />
                          </td>
                          <td className="py-2.5 px-3 text-[#5E5B85]">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </td>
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

export default AdminDashboard;
