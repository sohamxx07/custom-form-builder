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
  AdminAnimatedValue,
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
      ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
      : scope === 'test'
      ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
      : 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]';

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
          className="h-9 text-xs border-[#CBD5E1]"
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
        <div className="space-y-6 cf-enter">
          <AdminPageHeader
            title="Platform Overview"
            description="Monitor and manage your CloudForms platform from one place."
            actions={
              <>
                <Button asChild variant="outline" size="sm" className="h-9 text-xs border-[#CBD5E1]">
                  <Link to="/admin/revenue">
                    <IndianRupee className="h-3.5 w-3.5 mr-1.5 text-[#4F46E5]" />
                    Revenue Ledger
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="h-9 text-xs border-[#CBD5E1]">
                  <Link to="/admin/webhooks">
                    <Webhook className="h-3.5 w-3.5 mr-1.5 text-[#0284C7]" />
                    Webhook Monitor
                  </Link>
                </Button>
              </>
            }
          />

          {scope !== 'live' && (
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 flex items-start gap-3 text-xs text-[#0F172A] shadow-2xs">
              <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
              <p className="text-[#475569] leading-relaxed">
                <strong className="text-[#D97706]">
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
            {/* Left 5 Cols: Flagship Financial Control Panel */}
            <div className="xl:col-span-5 cf-card-admin relative overflow-hidden rounded-2xl bg-[#0F172A] text-white border border-[#1E293B] shadow-[0_12px_32px_-12px_rgba(15,23,42,0.35)] flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#4F46E5]/20 blur-3xl"
              />

              <div className="relative p-6 space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#A5B4FC]">
                      <IndianRupee className="h-3 w-3" />
                      Net Collected Revenue
                    </span>
                    <Link
                      to="/admin/revenue"
                      className="group/link inline-flex items-center gap-1 text-[11px] font-semibold text-[#94A3B8] hover:text-white transition-colors duration-200"
                    >
                      <span>Revenue Ledger</span>
                      <ArrowRight className="h-3 w-3 cf-icon-shift" />
                    </Link>
                  </div>

                  <div>
                    <p className="font-display text-4xl sm:text-[44px] font-bold tracking-tight text-white tabular-nums leading-none">
                      {typeof r.netRevenuePaise === 'number' ? (
                        <AdminAnimatedValue
                          value={r.netRevenuePaise / 100}
                          formattedFallback={r.formattedNetRevenue || '₹0.00'}
                          prefix="₹"
                          decimals={2}
                        />
                      ) : (
                        r.formattedNetRevenue || '₹0.00'
                      )}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-2.5 leading-relaxed">
                      Verified captured payments minus{' '}
                      <span className="font-mono text-[#CBD5E1]">
                        {r.formattedRefundedAmount || '₹0.00'}
                      </span>{' '}
                      refunded ({scopeLabel}).
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-3 divide-x divide-white/10 text-xs">
                  <div className="pr-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8] block">
                      Gross
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums mt-1 block">
                      {r.formattedGrossCollected || '₹0.00'}
                    </span>
                  </div>
                  <div className="px-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8] block">
                      Manual
                    </span>
                    <span className="font-mono font-bold text-[#A5B4FC] tabular-nums mt-1 block">
                      {r.formattedManualRevenue || '₹0.00'}
                    </span>
                  </div>
                  <div className="pl-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8] block">
                      AutoPay
                    </span>
                    <span className="font-mono font-bold text-[#34D399] tabular-nums mt-1 block">
                      {r.formattedAutopayRevenue || '₹0.00'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: 2x2 Primary KPI Grid */}
            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminStatCard
                label="Total Registered Users"
                value={u.totalUsers ?? 0}
                numericValue={u.totalUsers ?? 0}
                staggerIndex={0}
                hint={`${u.superAdminCount ?? 0} super admin account(s)`}
                icon={Users}
                tone="indigo"
              />
              <AdminStatCard
                label="Active Pro Subscribers"
                value={u.totalProSubscribers ?? 0}
                numericValue={u.totalProSubscribers ?? 0}
                staggerIndex={1}
                badge={`${Math.round(proShare)}% Pro`}
                progress={proShare}
                hint="Currently active Pro entitlements"
                icon={Sparkles}
                tone="emerald"
              />
              <AdminStatCard
                label="Verified Payments"
                value={p.totalSuccessfulPayments ?? 0}
                numericValue={p.totalSuccessfulPayments ?? 0}
                staggerIndex={2}
                hint={`${p.totalFailedPayments ?? 0} failed · ${p.totalPendingPayments ?? 0} pending excluded`}
                icon={CheckCircle2}
                tone="emerald"
              />
              <AdminStatCard
                label="Webhook Events"
                value={totalWebhooks}
                numericValue={totalWebhooks}
                staggerIndex={3}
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
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 cf-enter cf-enter-delay-1">
            {/* Left 7 Cols: Platform Forms & Response Activity */}
            <AdminPanel
              className="xl:col-span-7"
              title="Platform Forms & Response Activity"
              description="Form creation volume, live publishing rate, and total respondent submissions."
              contentClassName="p-0"
              actions={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                  <Link to="/admin/forms">
                    <span>Manage Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Total Forms Created
                    </span>
                    <FileText className="h-4 w-4 text-[#4F46E5]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#0F172A] mt-2 tabular-nums">
                    {f.totalFormsCreated ?? 0}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">Forms matching current scope</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Published Forms
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#10B981]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#0F172A] mt-2 tabular-nums">
                    {f.publishedForms ?? 0}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">Publicly accepting submissions</p>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Total Responses
                    </span>
                    <Inbox className="h-4 w-4 text-[#0284C7]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#0F172A] mt-2 tabular-nums">
                    {f.totalResponses ?? 0}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">Across all scoped forms</p>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <span className="text-[#64748B]">Draft Forms: </span>
                    <strong className="font-mono text-[#0F172A] tabular-nums">
                      {f.draftForms ?? 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Active Form Creators: </span>
                    <strong className="font-mono text-[#0F172A] tabular-nums inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-[#10B981]" />
                      {f.activeFormCreators ?? 0}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 min-w-[180px]">
                  <span className="text-[11px] font-medium text-[#64748B]">Publish Rate</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4F46E5]"
                      style={{ width: `${totalFormsCount > 0 ? Math.max(4, Math.min(100, Math.round(publishRate))) : 0}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#0F172A] tabular-nums">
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
                <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                  <Link to="/admin/subscriptions">
                    <span>Subscriptions</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              <div className="space-y-4">
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[#10B981]/15 text-[#059669] border border-[#A7F3D0] flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A]">Active Subscriptions</p>
                      <p className="text-[11px] text-[#64748B]">Active Pro terms</p>
                    </div>
                  </div>
                  <span className="font-display text-2xl font-bold text-[#059669] tabular-nums">
                    {s.activeSubscriptions ?? 0}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Manual Renewals</span>
                      <CreditCard className="h-3.5 w-3.5 text-[#4F46E5]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#0F172A] mt-1.5 tabular-nums">
                      {p.manualRenewalPurchases ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>AutoPay Mandates</span>
                      <Repeat className="h-3.5 w-3.5 text-[#0284C7]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#0F172A] mt-1.5 tabular-nums">
                      {s.autopaySubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Expired Terms</span>
                      <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#0F172A] mt-1.5 tabular-nums">
                      {s.expiredSubscriptions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Cancelled Terms</span>
                      <XCircle className="h-3.5 w-3.5 text-[#EF4444]" />
                    </div>
                    <p className="font-display text-xl font-bold text-[#0F172A] mt-1.5 tabular-nums">
                      {s.cancelledSubscriptions ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            </AdminPanel>
          </div>

          {/* 3. ACCOUNTS, REFUNDS & PLATFORM HEALTH STRIP */}
          <AdminPanel contentClassName="p-0">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Total Free Users
                  </p>
                  <p className="font-display text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                    {u.totalFreeUsers ?? 0}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">Effective Free tier accounts</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[#0F172A] flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Refunded Adjustments
                  </p>
                  <p className="font-display text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                    {r.formattedRefundedAmount || '₹0.00'}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {p.totalRefundedPayments ?? 0} refunded transactions
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#EF4444] flex items-center justify-center shrink-0">
                  <XCircle className="h-4 w-4" />
                </div>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Webhook Processing Status
                  </p>
                  <p
                    className={`font-display text-2xl font-bold mt-1 tabular-nums ${
                      webhookHealthRate === null
                        ? 'text-[#64748B]'
                        : webhookHealthRate >= 90
                        ? 'text-[#10B981]'
                        : 'text-[#F59E0B]'
                    }`}
                  >
                    {webhookHealthRate === null
                      ? 'No Events'
                      : `${Math.round(webhookHealthRate)}% Processed`}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
                    <span>{scopeLabel}</span>
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center shrink-0">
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
                <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                  <Link to="/admin/users">
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentUsers.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No users recorded in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {recentUsers.map((usr) => (
                    <div
                      key={usr.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] font-bold flex items-center justify-center shrink-0">
                          {(usr.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A] truncate">{usr.name}</p>
                          <p className="text-[11px] text-[#64748B] truncate">{usr.email}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminEnvironmentBadge gatewayMode={usr.gatewayMode} />
                        <p className="text-[10px] text-[#64748B]">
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
                <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                  <Link to="/admin/forms">
                    <span>Explore Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentForms.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No forms created in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {recentForms.map((frm) => (
                    <div
                      key={frm.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A] truncate">{frm.title}</p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          By {frm.creator?.name || 'User'} · {frm.responseCount ?? 0} responses
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <AdminStatusBadge status={frm.status} />
                        <p className="text-[10px] text-[#64748B]">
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
                <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                  <Link to="/admin/payments">
                    <span>Payments</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              }
            >
              {recentSuccessfulPayments.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No successful payments in this scope yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {recentSuccessfulPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A] truncate">{pay.user?.name || 'User'}</p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {pay.planName} · {pay.receiptNumber}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold text-[#10B981] tabular-nums">
                          {pay.formattedAmount}
                        </p>
                        <p className="text-[10px] text-[#64748B]">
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
            contentClassName={recentTransactions.length > 0 ? 'p-0' : 'p-5'}
            actions={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs border-[#CBD5E1]">
                <Link to="/admin/payments">
                  <span>View All Payments</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            }
          >
            {recentTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B]">
                {scope === 'live'
                  ? 'No verified live production transactions recorded yet.'
                  : 'No transactions recorded in this scope yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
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
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors duration-200">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[#0F172A]">{tx.receiptNumber}</div>
                          <div className="text-[10px] font-mono text-[#64748B]">
                            {tx.razorpayPaymentId || `REF-${tx.id}`}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-medium text-[#0F172A]">{tx.user?.name || 'User'}</div>
                          <div className="text-[11px] text-[#64748B]">{tx.user?.email || '—'}</div>
                        </td>
                        <td className="py-3 px-3.5 font-medium text-[#0F172A]">{tx.planName}</td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.billingMethod} />
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminEnvironmentBadge gatewayMode={tx.gatewayMode} />
                        </td>
                        <td className="py-3 px-3.5 font-mono font-bold text-[#0F172A] tabular-nums">
                          {tx.formattedAmount}
                        </td>
                        <td className="py-3 px-3.5">
                          <AdminStatusBadge status={tx.status} />
                        </td>
                        <td className="py-3 px-3.5 text-[#64748B]">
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
