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
  FileText,
  FileCheck2,
  FileEdit,
  Inbox,
  UserCheck,
} from 'lucide-react';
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

const AdminDashboard = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async (targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getOverview({ scope: targetScope });
      setOverview(data);
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Super Admin overview statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview(scope);
  }, [scope]);

  const u = overview?.users || {};
  const f = overview?.forms || {};
  const s = overview?.subscriptions || {};
  const p = overview?.payments || {};
  const r = overview?.revenue || {};
  const w = overview?.webhooks || {};
  const recentUsers = overview?.recentUsers || [];
  const recentForms = overview?.recentForms || [];
  const recentSuccessfulPayments = overview?.recentSuccessfulPayments || [];
  const recentTransactions = overview?.recentTransactions || [];

  return (
    <AdminShell
      title="Super Admin Overview"
      subtitle={`Scoped database-backed metrics (${scope === 'live' ? 'Live Production Only' : scope === 'test' ? 'Test & Synthetic' : 'All Combined Audit'}).`}
      actions={
        <Button variant="outline" size="sm" onClick={() => loadOverview(scope)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </Button>
      }
    >
      {loading && !overview ? (
        <AdminLoadingState label="Computing database statistics..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => loadOverview(scope)} />
      ) : (
        <>
          {/* User Metrics */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68738A]">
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
                tone="slate"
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
                tone="cyan"
              />
            </div>
          </section>

          {/* Platform Form & Response Activity */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68738A]">
              Platform Forms &amp; Response Activity
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <AdminStatCard
                label="Total Forms Created"
                value={f.totalFormsCreated ?? 0}
                hint="Forms matching current scope"
                icon={FileText}
                tone="indigo"
              />
              <AdminStatCard
                label="Published Forms"
                value={f.publishedForms ?? 0}
                hint="Publicly accepting submissions"
                icon={FileCheck2}
                tone="emerald"
              />
              <AdminStatCard
                label="Draft Forms"
                value={f.draftForms ?? 0}
                hint="Unpublished builder drafts"
                icon={FileEdit}
                tone="amber"
              />
              <AdminStatCard
                label="Total Responses"
                value={f.totalResponses ?? 0}
                hint="Across all scoped forms"
                icon={Inbox}
                tone="cyan"
              />
              <AdminStatCard
                label="Active Form Creators"
                value={f.activeFormCreators ?? 0}
                hint="Distinct creators with forms"
                icon={UserCheck}
                tone="emerald"
              />
            </div>
          </section>

          {/* Subscription Lifecycle Metrics */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68738A]">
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
                tone="cyan"
              />
            </div>
          </section>

          {/* Payments & Verified Revenue Summary */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68738A]">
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

          {/* Recent Activity Feeds: Users, Forms, and Successful Payments */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Recent Users */}
            <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-sm font-bold text-[#172033]">Recent Users</CardTitle>
                  <CardDescription className="text-xs text-[#68738A]">Newest registered accounts</CardDescription>
                </div>
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/users">
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="pt-0 flex-1">
                {recentUsers.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#68738A]">No users recorded in this scope yet.</p>
                ) : (
                  <div className="divide-y divide-[#E3E7F0]/70">
                    {recentUsers.map((usr) => (
                      <div key={usr.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#172033] truncate">{usr.name}</p>
                          <p className="text-[11px] text-[#68738A] truncate">{usr.email}</p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <AdminEnvironmentBadge gatewayMode={usr.gatewayMode} />
                          <p className="text-[10px] text-[#68738A]">
                            {new Date(usr.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Form Creations */}
            <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-sm font-bold text-[#172033]">Recent Form Creations</CardTitle>
                  <CardDescription className="text-xs text-[#68738A]">Latest created forms platform-wide</CardDescription>
                </div>
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/forms">
                    <span>Explore Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="pt-0 flex-1">
                {recentForms.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#68738A]">No forms created in this scope yet.</p>
                ) : (
                  <div className="divide-y divide-[#E3E7F0]/70">
                    {recentForms.map((frm) => (
                      <div key={frm.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#172033] truncate">{frm.title}</p>
                          <p className="text-[11px] text-[#68738A] truncate">
                            By {frm.creator?.name || 'User'} · {frm.responseCount ?? 0} responses
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <AdminStatusBadge status={frm.status} />
                          <p className="text-[10px] text-[#68738A]">
                            {new Date(frm.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Successful Payments */}
            <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-sm font-bold text-[#172033]">Recent Successful Payments</CardTitle>
                  <CardDescription className="text-xs text-[#68738A]">Verified captured Pro checkouts</CardDescription>
                </div>
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/payments">
                    <span>Payments</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="pt-0 flex-1">
                {recentSuccessfulPayments.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#68738A]">No successful payments in this scope yet.</p>
                ) : (
                  <div className="divide-y divide-[#E3E7F0]/70">
                    {recentSuccessfulPayments.map((pay) => (
                      <div key={pay.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#172033] truncate">{pay.user?.name || 'User'}</p>
                          <p className="text-[11px] text-[#68738A] truncate">
                            {pay.planName} · {pay.receiptNumber}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-emerald-700">{pay.formattedAmount}</p>
                          <p className="text-[10px] text-[#68738A]">
                            {new Date(pay.capturedAt || pay.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Verified Transactions Table */}
          <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-[#172033]">
                  Recent Transactions
                </CardTitle>
                <CardDescription className="text-xs text-[#68738A]">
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
                <div className="py-8 text-center text-xs text-[#68738A]">
                  {scope === 'live'
                    ? 'No verified live production transactions recorded yet.'
                    : 'No transactions recorded in this scope yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-[#E3E7F0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5F6FA] text-[#68738A] border-b border-[#E3E7F0]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Receipt / Gateway ID</th>
                        <th className="py-2.5 px-3 font-semibold">User</th>
                        <th className="py-2.5 px-3 font-semibold">Plan</th>
                        <th className="py-2.5 px-3 font-semibold">Method</th>
                        <th className="py-2.5 px-3 font-semibold">Environment</th>
                        <th className="py-2.5 px-3 font-semibold">Amount</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E7F0]/70">
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#F5F6FA]/80">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#172033]">{tx.receiptNumber}</div>
                            <div className="text-[10px] font-mono text-[#68738A]">
                              {tx.razorpayPaymentId || `REF-${tx.id}`}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#172033]">{tx.user?.name || 'User'}</div>
                            <div className="text-[11px] text-[#68738A]">{tx.user?.email || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#172033]">{tx.planName}</td>
                          <td className="py-2.5 px-3">
                            <AdminStatusBadge status={tx.billingMethod} />
                          </td>
                          <td className="py-2.5 px-3">
                            <AdminEnvironmentBadge gatewayMode={tx.gatewayMode} />
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#172033] tabular-nums">{tx.formattedAmount}</td>
                          <td className="py-2.5 px-3">
                            <AdminStatusBadge status={tx.status} />
                          </td>
                          <td className="py-2.5 px-3 text-[#68738A]">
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
