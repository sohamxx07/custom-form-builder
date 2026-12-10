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
      ? 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30'
      : scope === 'test'
      ? 'bg-[#E9B45B]/12 text-[#E9B45B] border-[#E9B45B]/30'
      : 'bg-[#6D9EFF]/12 text-[#6D9EFF] border-[#6D9EFF]/30';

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
                    <IndianRupee className="h-3.5 w-3.5 mr-1.5 text-[#45CDBB]" />
                    Revenue Ledger
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                  <Link to="/admin/webhooks">
                    <Webhook className="h-3.5 w-3.5 mr-1.5 text-[#6D9EFF]" />
                    Webhook Monitor
                  </Link>
                </Button>
              </>
            }
          />

          {scope !== 'live' && (
            <div className="rounded-xl border border-[#E9B45B]/30 bg-[#E9B45B]/10 px-4 py-3 flex items-start gap-3 text-xs text-[#F4F7FB]">
              <AlertTriangle className="h-4 w-4 text-[#E9B45B] shrink-0 mt-0.5" />
              <p className="text-[#9AA9BC] leading-relaxed">
                <strong className="text-[#E9B45B]">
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
            <div className="xl:col-span-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-[#151F30] via-[#101A2B] to-[#0B1220] text-[#F4F7FB] border border-[#29374A] p-6 flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full blur-3xl opacity-20"
                style={{ background: 'radial-gradient(circle, #6D9EFF 0%, transparent 70%)' }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full blur-3xl opacity-15"
                style={{ background: 'radial-gradient(circle, #45CDBB 0%, transparent 70%)' }}
              />

              <div className="relative space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#45CDBB]/12 border border-[#45CDBB]/25 px-3 py-1 text-[11px] font-semibold text-[#45CDBB]">
                    <IndianRupee className="h-3 w-3" />
                    Net Collected Revenue
                  </span>
                  <Link
                    to="/admin/revenue"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9AA9BC] hover:text-[#F4F7FB] transition-colors duration-micro"
                  >
                    <span>Revenue Ledger</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div>
                  <p className="font-display text-4xl sm:text-[42px] font-bold tracking-tight text-[#F4F7FB] tabular-nums leading-none">
                    {r.formattedNetRevenue || '₹0.00'}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-2">
                    Verified captured payments minus refunded adjustments ({scopeLabel}).
                  </p>
                </div>
              </div>

              <div className="relative mt-6 pt-4 border-t border-[#29374A] grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#9AA9BC] block">
                    Gross Collected
                  </span>
                  <span className="font-mono font-bold text-[#F4F7FB] tabular-nums mt-0.5 block">
                    {r.formattedGrossCollected || '₹0.00'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#9AA9BC] block">
                    Manual
                  </span>
                  <span className="font-mono font-bold text-[#6D9EFF] tabular-nums mt-0.5 block">
                    {r.formattedManualRevenue || '₹0.00'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#9AA9BC] block">
                    AutoPay
                  </span>
                  <span className="font-mono font-bold text-[#45CDBB] tabular-nums mt-0.5 block">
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
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#29374A]">
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                      Total Forms Created
                    </span>
                    <FileText className="h-4 w-4 text-[#6D9EFF]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#F4F7FB] mt-2 tabular-nums">
                    {f.totalFormsCreated ?? 0}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-1">Forms matching current scope</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                      Published Forms
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#35C98A]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#F4F7FB] mt-2 tabular-nums">
                    {f.publishedForms ?? 0}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-1">Publicly accepting submissions</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                      Total Responses
                    </span>
                    <Inbox className="h-4 w-4 text-[#45CDBB]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#F4F7FB] mt-2 tabular-nums">
                    {f.totalResponses ?? 0}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-1">Across all scoped forms</p>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#101A2B] border-t border-[#29374A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <span className="text-[#9AA9BC]">Draft Forms: </span>
                    <strong className="font-mono text-[#F4F7FB] tabular-nums">
                      {f.draftForms ?? 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#9AA9BC]">Active Form Creators: </span>
                    <strong className="font-mono text-[#F4F7FB] tabular-nums inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-[#35C98A]" />
                      {f.activeFormCreators ?? 0}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 min-w-[180px]">
                  <span className="text-[11px] font-medium text-[#9AA9BC]">Publish Rate</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#0B1220] border border-[#29374A] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#45CDBB]"
                      style={{ width: `${totalFormsCount > 0 ? Math.max(4, Math.min(100, Math.round(publishRate))) : 0}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#F4F7FB] tabular-nums">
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
                <div className="rounded-xl bg-[#35C98A]/10 border border-[#35C98A]/25 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[#35C98A]/15 text-[#35C98A] border border-[#35C98A]/30 flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F4F7FB]">Active Subscriptions</p>
                      <p className="text-[11px] text-[#9AA9BC]">Active Pro terms</p>
                    </div>
                  </div>
                  <span className="font-display text-2xl font-bold text-[#35C98A] tabular-nums">
                    {s.activeSubscriptions ?? 0}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#29374A] bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#9AA9BC]">
                      <span>Manual Renewals</span>
                      <CreditCard className="h-3.5 w-3.5 text-[#6D9EFF]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#F4F7FB] mt-1.5 tabular-nums">
                      {p.manualRenewalPurchases ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#29374A] bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#9AA9BC]">
                      <span>AutoPay Mandates</span>
                      <Repeat className="h-3.5 w-3.5 text-[#45CDBB]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#F4F7FB] mt-1.5 tabular-nums">
                      {s.autopaySubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#29374A] bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#9AA9BC]">
                      <span>Expired Terms</span>
                      <Clock className="h-3.5 w-3.5 text-[#E9B45B]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#F4F7FB] mt-1.5 tabular-nums">
                      {s.expiredSubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#29374A] bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#9AA9BC]">
                      <span>Cancelled Terms</span>
                      <XCircle className="h-3.5 w-3.5 text-[#EF747B]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#F4F7FB] mt-1.5 tabular-nums">
                      {s.cancelledSubscriptions ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            </AdminPanel>
          </div>

          {/* 3. ACCOUNTS, REFUNDS & PLATFORM HEALTH STRIP */}
          <AdminPanel contentClassName="p-0">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#29374A]">
              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                    Total Free Users
                  </p>
                  <p className="font-display text-2xl font-bold text-[#F4F7FB] mt-1 tabular-nums">
                    {u.totalFreeUsers ?? 0}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-0.5">Effective Free tier accounts</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#1B293B] border border-[#29374A] text-[#F4F7FB] flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                    Refunded Adjustments
                  </p>
                  <p className="font-display text-2xl font-bold text-[#F4F7FB] mt-1 tabular-nums">
                    {r.formattedRefundedAmount || '₹0.00'}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-0.5">
                    {p.totalRefundedPayments ?? 0} refunded transactions
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#EF747B]/12 border border-[#EF747B]/25 text-[#EF747B] flex items-center justify-center shrink-0">
                  <XCircle className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                    Webhook Processing Status
                  </p>
                  <p
                    className={`font-display text-2xl font-bold mt-1 tabular-nums ${
                      webhookHealthRate === null
                        ? 'text-[#9AA9BC]'
                        : webhookHealthRate >= 90
                        ? 'text-[#35C98A]'
                        : 'text-[#E9B45B]'
                    }`}
                  >
                    {webhookHealthRate === null
                      ? 'No Events'
                      : `${Math.round(webhookHealthRate)}% Processed`}
                  </p>
                  <p className="text-xs text-[#9AA9BC] mt-0.5 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#45CDBB]" />
                    <span>{scopeLabel}</span>
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[#45CDBB] flex items-center justify-center shrink-0">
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
                <p className="py-8 text-center text-xs text-[#9AA9BC]">
                  No users recorded in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#29374A]">
                  {recentUsers.map((usr) => (
                    <div
                      key={usr.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-[#6D9EFF]/12 border border-[#6D9EFF]/25 text-[#6D9EFF] font-bold flex items-center justify-center shrink-0">
                          {(usr.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F4F7FB] truncate">{usr.name}</p>
                          <p className="text-[11px] text-[#9AA9BC] truncate">{usr.email}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminEnvironmentBadge gatewayMode={usr.gatewayMode} />
                        <p className="text-[10px] text-[#9AA9BC]">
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
                <p className="py-8 text-center text-xs text-[#9AA9BC]">
                  No forms created in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#29374A]">
                  {recentForms.map((frm) => (
                    <div
                      key={frm.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F4F7FB] truncate">{frm.title}</p>
                        <p className="text-[11px] text-[#9AA9BC] truncate">
                          By {frm.creator?.name || 'User'} · {frm.responseCount ?? 0} responses
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminStatusBadge status={frm.status} />
                        <p className="text-[10px] text-[#9AA9BC]">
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
                <p className="py-8 text-center text-xs text-[#9AA9BC]">
                  No successful payments in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#29374A]">
                  {recentSuccessfulPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F4F7FB] truncate">{pay.user?.name || 'User'}</p>
                        <p className="text-[11px] text-[#9AA9BC] truncate">
                          {pay.planName} · {pay.receiptNumber}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold text-[#35C98A] tabular-nums">
                          {pay.formattedAmount}
                        </p>
                        <p className="text-[10px] text-[#9AA9BC]">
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
              <div className="py-8 text-center text-xs text-[#9AA9BC]">
                {scope === 'live'
                  ? 'No verified live production transactions recorded yet.'
                  : 'No transactions recorded in this scope yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#29374A]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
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
                  <tbody className="divide-y divide-[#29374A]">
                    {recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#1B293B]/60 transition-colors duration-micro">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[#F4F7FB]">{tx.receiptNumber}</div>
                          <div className="text-[10px] font-mono text-[#9AA9BC]">
                            {tx.razorpayPaymentId || `REF-${tx.id}`}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-medium text-[#F4F7FB]">{tx.user?.name || 'User'}</div>
                          <div className="text-[11px] text-[#9AA9BC]">{tx.user?.email || '—'}</div>
                        </td>
                        <td className="py-3 px-3.5 font-medium text-[#F4F7FB]">{tx.planName}</td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.billingMethod} />
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminEnvironmentBadge gatewayMode={tx.gatewayMode} />
                        </td>
                        <td className="py-3 px-3.5 font-mono font-bold text-[#F4F7FB] tabular-nums">
                          {tx.formattedAmount}
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.status} />
                        </td>
                        <td className="py-3 px-3.5 text-[#9AA9BC]">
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
