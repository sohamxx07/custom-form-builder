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
  Inbox,
  UserCheck,
  ShieldCheck,
  Activity,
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

  const totalUsersCount = Number(u.totalUsers || 0);
  const proSubscribersCount = Number(u.totalProSubscribers || 0);
  const proShare = totalUsersCount > 0 ? (proSubscribersCount / totalUsersCount) * 100 : 0;

  const totalWebhooks = Number(w.total || 0);
  const processedWebhooks = Number(w.processed || 0);
  const failedWebhooks = Number(w.failed || 0);
  const webhookHealthRate = totalWebhooks > 0 ? (processedWebhooks / totalWebhooks) * 100 : null;

  const totalFormsCount = Number(f.totalFormsCreated || 0);
  const publishedFormsCount = Number(f.publishedForms || 0);
  const publishRate = totalFormsCount > 0 ? (publishedFormsCount / totalFormsCount) * 100 : 0;

  const scopeLabel =
    scope === 'live'
      ? 'Live Production Only'
      : scope === 'test'
      ? 'Test & Synthetic'
      : 'All Combined Audit';

  const scopeBadgeColor =
    scope === 'live'
      ? 'bg-[#368467]/12 text-[#368467] border-[#368467]/30'
      : scope === 'test'
      ? 'bg-[#B98137]/12 text-[#B98137] border-[#B98137]/30'
      : 'bg-[#4D766B]/12 text-[#4D766B] border-[#4D766B]/30';

  return (
    <AdminShell
      title="Platform Overview"
      subtitle={`Scoped database-backed metrics (${scopeLabel}).`}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => loadOverview(scope)}
          disabled={loading}
          className="h-9 text-xs"
        >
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
        <div className="space-y-6">
          <AdminPageHeader
            badge="Admin Console · Overview"
            title="Platform Control Center"
            description="Monitor user growth, form publishing, active Pro subscriptions, verified payments, net revenue, and webhook processing."
            scopeNotice={
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${scopeBadgeColor}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Scope: {scopeLabel}
              </span>
            }
            actions={
              <>
                <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                  <Link to="/admin/revenue">
                    <IndianRupee className="h-3.5 w-3.5 mr-1.5 text-[#D97757]" />
                    Revenue Ledger
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                  <Link to="/admin/webhooks">
                    <Webhook className="h-3.5 w-3.5 mr-1.5 text-[#4D766B]" />
                    Webhook Monitor
                  </Link>
                </Button>
              </>
            }
          />

          {scope !== 'live' && (
            <div className="rounded-xl border border-[#B98137]/30 bg-[#B98137]/10 px-4 py-3 flex items-start gap-3 text-xs text-[#292720]">
              <AlertTriangle className="h-4 w-4 text-[#B98137] shrink-0 mt-0.5" />
              <p className="text-[#68665F] leading-relaxed">
                <strong className="text-[#B98137]">
                  {scope === 'test' ? 'Test & Synthetic Scope Active:' : 'Audit View Active (All Data):'}
                </strong>{' '}
                {scope === 'test'
                  ? 'Metrics below reflect test/synthetic sandbox records and do not represent live customer revenue.'
                  : 'This audit view combines Live, Test/Synthetic, and Unclassified records. Switch to Live Production Only for verified production revenue.'}
              </p>
            </div>
          )}

          {/* 1. ASYMMETRIC HERO CONTROL ROW: Flagship Revenue Panel + 2x2 Core KPIs */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left 5 Cols: Financial Control Panel */}
            <div className="xl:col-span-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-[#FFFFFF] via-[#F1EFE9] to-[#F7F5F0] text-[#292720] border border-[#E7E3DA] p-6 flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full blur-3xl opacity-20"
                style={{ background: 'radial-gradient(circle, #4D766B 0%, transparent 70%)' }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full blur-3xl opacity-15"
                style={{ background: 'radial-gradient(circle, #D97757 0%, transparent 70%)' }}
              />

              <div className="relative space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97757]/12 border border-[#D97757]/25 px-3 py-1 text-[11px] font-semibold text-[#D97757]">
                    <IndianRupee className="h-3 w-3" />
                    Net Collected Revenue
                  </span>
                  <Link
                    to="/admin/revenue"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#68665F] hover:text-[#292720] transition-colors duration-micro"
                  >
                    <span>Revenue Ledger</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div>
                  <p className="font-display text-4xl sm:text-[42px] font-bold tracking-tight text-[#292720] tabular-nums leading-none">
                    {r.formattedNetRevenue || '₹0.00'}
                  </p>
                  <p className="text-xs text-[#68665F] mt-2">
                    Verified captured payments minus refunded adjustments ({scopeLabel}).
                  </p>
                </div>
              </div>

              <div className="relative mt-6 pt-4 border-t border-[#E7E3DA] grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#68665F] block">
                    Gross Collected
                  </span>
                  <span className="font-mono font-bold text-[#292720] tabular-nums mt-0.5 block">
                    {r.formattedGrossCollected || '₹0.00'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#68665F] block">
                    Manual
                  </span>
                  <span className="font-mono font-bold text-[#4D766B] tabular-nums mt-0.5 block">
                    {r.formattedManualRevenue || '₹0.00'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#68665F] block">
                    AutoPay
                  </span>
                  <span className="font-mono font-bold text-[#D97757] tabular-nums mt-0.5 block">
                    {r.formattedAutopayRevenue || '₹0.00'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: 2x2 Primary KPI Grid */}
            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminStatCard
                label="Total Registered Users"
                value={u.totalUsers ?? 0}
                hint={`${u.superAdminCount ?? 0} super admin account(s)`}
                icon={Users}
                tone="blue"
              />
              <AdminStatCard
                label="Active Pro Subscribers"
                value={u.totalProSubscribers ?? 0}
                badge={`${Math.round(proShare)}% Pro`}
                progress={proShare}
                hint="Currently active Pro entitlements"
                icon={Sparkles}
                tone="emerald"
              />
              <AdminStatCard
                label="Verified Payments"
                value={p.totalSuccessfulPayments ?? 0}
                hint={`${p.totalFailedPayments ?? 0} failed · ${p.totalPendingPayments ?? 0} pending excluded`}
                icon={CheckCircle2}
                tone="emerald"
              />
              <AdminStatCard
                label="Webhook Events"
                value={totalWebhooks}
                badge={webhookHealthRate !== null ? `${Math.round(webhookHealthRate)}% ok` : 'No events'}
                progress={webhookHealthRate}
                hint={
                  totalWebhooks > 0
                    ? `${processedWebhooks} processed · ${failedWebhooks} failed`
                    : 'No webhook events recorded in this scope'
                }
                icon={Webhook}
                tone="cyan"
              />
            </div>
          </div>

          {/* 2. OPERATIONAL ARCHITECTURE: Platform Forms Activity + Pro Subscription Lifecycle */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left 7 Cols: Platform Forms & Response Activity */}
            <AdminPanel
              className="xl:col-span-7"
              title="Platform Forms & Response Activity"
              description="Form creation volume, live publishing rate, and total respondent submissions."
              contentClassName="p-0"
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/forms">
                    <span>Manage Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E3DA]">
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                      Total Forms Created
                    </span>
                    <FileText className="h-4 w-4 text-[#4D766B]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#292720] mt-2 tabular-nums">
                    {f.totalFormsCreated ?? 0}
                  </p>
                  <p className="text-xs text-[#68665F] mt-1">Forms matching current scope</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                      Published Forms
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#368467]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#292720] mt-2 tabular-nums">
                    {f.publishedForms ?? 0}
                  </p>
                  <p className="text-xs text-[#68665F] mt-1">Publicly accepting submissions</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                      Total Responses
                    </span>
                    <Inbox className="h-4 w-4 text-[#D97757]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#292720] mt-2 tabular-nums">
                    {f.totalResponses ?? 0}
                  </p>
                  <p className="text-xs text-[#68665F] mt-1">Across all scoped forms</p>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#F1EFE9] border-t border-[#E7E3DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <span className="text-[#68665F]">Draft Forms: </span>
                    <strong className="font-mono text-[#292720] tabular-nums">
                      {f.draftForms ?? 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#68665F]">Active Form Creators: </span>
                    <strong className="font-mono text-[#292720] tabular-nums inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-[#368467]" />
                      {f.activeFormCreators ?? 0}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 min-w-[180px]">
                  <span className="text-[11px] font-medium text-[#68665F]">Publish Rate</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#F7F5F0] border border-[#E7E3DA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D97757]"
                      style={{ width: `${totalFormsCount > 0 ? Math.max(4, Math.min(100, Math.round(publishRate))) : 0}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#292720] tabular-nums">
                    {Math.round(publishRate)}%
                  </span>
                </div>
              </div>
            </AdminPanel>

            {/* Right 5 Cols: Pro Subscription Lifecycle */}
            <AdminPanel
              className="xl:col-span-5"
              title="Pro Subscription Lifecycle"
              description="Active entitlements, billing channels, and renewal states."
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/subscriptions">
                    <span>Subscriptions</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              <div className="space-y-4">
                <div className="rounded-xl bg-[#368467]/10 border border-[#368467]/25 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[#368467]/15 text-[#368467] border border-[#368467]/30 flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#292720]">Active Subscriptions</p>
                      <p className="text-[11px] text-[#68665F]">Active Pro terms</p>
                    </div>
                  </div>
                  <span className="font-display text-2xl font-bold text-[#368467] tabular-nums">
                    {s.activeSubscriptions ?? 0}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#68665F]">
                      <span>Manual Renewals</span>
                      <CreditCard className="h-3.5 w-3.5 text-[#4D766B]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#292720] mt-1.5 tabular-nums">
                      {p.manualRenewalPurchases ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#68665F]">
                      <span>AutoPay Mandates</span>
                      <Repeat className="h-3.5 w-3.5 text-[#D97757]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#292720] mt-1.5 tabular-nums">
                      {s.autopaySubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#68665F]">
                      <span>Expired Terms</span>
                      <Clock className="h-3.5 w-3.5 text-[#B98137]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#292720] mt-1.5 tabular-nums">
                      {s.expiredSubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E7E3DA] bg-[#F7F5F0] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#68665F]">
                      <span>Cancelled Terms</span>
                      <XCircle className="h-3.5 w-3.5 text-[#C45C55]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#292720] mt-1.5 tabular-nums">
                      {s.cancelledSubscriptions ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            </AdminPanel>
          </div>

          {/* 3. ACCOUNTS, REFUNDS & PLATFORM HEALTH STRIP */}
          <AdminPanel contentClassName="p-0">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E7E3DA]">
              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                    Total Free Users
                  </p>
                  <p className="font-display text-2xl font-bold text-[#292720] mt-1 tabular-nums">
                    {u.totalFreeUsers ?? 0}
                  </p>
                  <p className="text-xs text-[#68665F] mt-0.5">Effective Free tier accounts</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#F1EFE9] border border-[#E7E3DA] text-[#292720] flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                    Refunded Adjustments
                  </p>
                  <p className="font-display text-2xl font-bold text-[#292720] mt-1 tabular-nums">
                    {r.formattedRefundedAmount || '₹0.00'}
                  </p>
                  <p className="text-xs text-[#68665F] mt-0.5">
                    {p.totalRefundedPayments ?? 0} refunded transactions
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#C45C55]/12 border border-[#C45C55]/25 text-[#C45C55] flex items-center justify-center shrink-0">
                  <XCircle className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F]">
                    Webhook Processing Status
                  </p>
                  <p
                    className={`font-display text-2xl font-bold mt-1 tabular-nums ${
                      webhookHealthRate === null
                        ? 'text-[#68665F]'
                        : webhookHealthRate >= 90
                        ? 'text-[#368467]'
                        : 'text-[#B98137]'
                    }`}
                  >
                    {webhookHealthRate === null
                      ? 'No Events'
                      : `${Math.round(webhookHealthRate)}% Processed`}
                  </p>
                  <p className="text-xs text-[#68665F] mt-0.5 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D97757]" />
                    <span>{scopeLabel}</span>
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#D97757]/12 border border-[#D97757]/25 text-[#D97757] flex items-center justify-center shrink-0">
                  <Activity className="h-4 w-4" />
                </div>
              </div>
            </div>
          </AdminPanel>

          {/* 4. RECENT ACTIVITY FEEDS */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Recent Users */}
            <AdminPanel
              title="Recent Users"
              description="Newest registered accounts"
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/users">
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentUsers.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#68665F]">
                  No users recorded in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E7E3DA]">
                  {recentUsers.map((usr) => (
                    <div
                      key={usr.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-[#4D766B]/12 border border-[#4D766B]/25 text-[#4D766B] font-bold flex items-center justify-center shrink-0">
                          {(usr.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#292720] truncate">{usr.name}</p>
                          <p className="text-[11px] text-[#68665F] truncate">{usr.email}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminEnvironmentBadge gatewayMode={usr.gatewayMode} />
                        <p className="text-[10px] text-[#68665F]">
                          {new Date(usr.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AdminPanel>

            {/* Recent Form Creations */}
            <AdminPanel
              title="Recent Form Creations"
              description="Latest created forms platform-wide"
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/forms">
                    <span>Explore Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentForms.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#68665F]">
                  No forms created in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E7E3DA]">
                  {recentForms.map((frm) => (
                    <div
                      key={frm.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#292720] truncate">{frm.title}</p>
                        <p className="text-[11px] text-[#68665F] truncate">
                          By {frm.creator?.name || 'User'} · {frm.responseCount ?? 0} responses
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminStatusBadge status={frm.status} />
                        <p className="text-[10px] text-[#68665F]">
                          {new Date(frm.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AdminPanel>

            {/* Recent Successful Payments */}
            <AdminPanel
              title="Recent Successful Payments"
              description="Verified captured Pro checkouts"
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link to="/admin/payments">
                    <span>Payments</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentSuccessfulPayments.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#68665F]">
                  No successful payments in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E7E3DA]">
                  {recentSuccessfulPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#292720] truncate">{pay.user?.name || 'User'}</p>
                        <p className="text-[11px] text-[#68665F] truncate">
                          {pay.planName} · {pay.receiptNumber}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold text-[#368467] tabular-nums">
                          {pay.formattedAmount}
                        </p>
                        <p className="text-[10px] text-[#68665F]">
                          {new Date(pay.capturedAt || pay.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AdminPanel>
          </div>

          {/* 5. RECENT VERIFIED TRANSACTIONS TABLE */}
          <AdminPanel
            title="Recent Transactions"
            description="Latest recorded subscription payments across Manual and AutoPay channels."
            actions={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link to="/admin/payments">
                  <span>View All Payments</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            }
          >
            {recentTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#68665F]">
                {scope === 'live'
                  ? 'No verified live production transactions recorded yet.'
                  : 'No transactions recorded in this scope yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#E7E3DA]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F5F0] text-[#68665F] border-b border-[#E7E3DA]">
                    <tr>
                      <th className="py-3 px-3.5 font-semibold">Receipt / Gateway ID</th>
                      <th className="py-3 px-3.5 font-semibold">User</th>
                      <th className="py-3 px-3.5 font-semibold">Plan</th>
                      <th className="py-3 px-3.5 font-semibold">Method</th>
                      <th className="py-3 px-3.5 font-semibold">Environment</th>
                      <th className="py-3 px-3.5 font-semibold">Amount</th>
                      <th className="py-3 px-3.5 font-semibold">Status</th>
                      <th className="py-3 px-3.5 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E3DA]">
                    {recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F1EFE9]/60 transition-colors duration-micro">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[#292720]">{tx.receiptNumber}</div>
                          <div className="text-[10px] font-mono text-[#68665F]">
                            {tx.razorpayPaymentId || `REF-${tx.id}`}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-medium text-[#292720]">{tx.user?.name || 'User'}</div>
                          <div className="text-[11px] text-[#68665F]">{tx.user?.email || '—'}</div>
                        </td>
                        <td className="py-3 px-3.5 font-medium text-[#292720]">{tx.planName}</td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.billingMethod} />
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminEnvironmentBadge gatewayMode={tx.gatewayMode} />
                        </td>
                        <td className="py-3 px-3.5 font-mono font-bold text-[#292720] tabular-nums">
                          {tx.formattedAmount}
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.status} />
                        </td>
                        <td className="py-3 px-3.5 text-[#68665F]">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        </div>
      )}
    </AdminShell>
  );
};

export default AdminDashboard;
