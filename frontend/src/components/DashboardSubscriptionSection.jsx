import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  History,
  Receipt,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Info,
  Smartphone,
  CreditCard,
  Loader2,
  Download,
} from 'lucide-react';

/**
 * Subscription & Pro Workspace section displayed at the bottom of the User Dashboard.
 * Preserves all existing Free/Pro quota, billing status, billing method, renewal/retry,
 * cancellation, and payment invoice functionality.
 */
const DashboardSubscriptionSection = ({
  subLoading,
  subError,
  subscription,
  totalCount,
  isPro,
  isManual,
  inGracePeriod,
  remainingGraceHours,
  paymentStatus,
  lifetimeFormsCreated,
  formLimit,
  remainingForms,
  fetchSubscription,
  navigate,
  manualRenewing,
  handleManualRenewal,
  setRetryError,
  setRetrySuccess,
  setRetryModalOpen,
  setCancelModalOpen,
  showHistory,
  setShowHistory,
  subHistory,
  historyLoading,
  fetchSubscriptionHistory,
  showPaymentHistory,
  setShowPaymentHistory,
  payments,
  paymentsLoading,
  paymentsError,
  paymentStatusFilter,
  setPaymentStatusFilter,
  paymentPage,
  setPaymentPage,
  paymentPagination,
  fetchPayments,
  downloadingInvoiceId,
  handleDownloadInvoice,
}) => {
  return (
    <section id="subscription-section" aria-label="Subscription & Pro Workspace" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
            Subscription &amp; Pro Workspace
          </h2>
          <p className="text-xs text-[#64748B]">
            Plan status, form creation limits, billing schedule, and payment receipts.
          </p>
        </div>
      </div>

      {/* 72-Hour AutoPay Grace Period Warning Banner */}
      {inGracePeriod && (
        <div className="p-4 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-2.5 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] shrink-0 mt-0.5 border border-[#F59E0B]/30">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  AutoPay Renewal Failed — 72-Hour Grace Period Active
                </h4>
                <span className="inline-flex items-center text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                  {remainingGraceHours}h Remaining
                </span>
                {paymentStatus?.mandate?.type && (
                  <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]">
                    {paymentStatus.mandate.type}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Your scheduled AutoPay renewal payment failed. Pro features and unlimited form creation remain fully active during this approved 72-hour grace period until{' '}
                <strong className="text-[#0F172A]">
                  {paymentStatus?.gracePeriod?.gracePeriodEndsAt
                    ? new Date(paymentStatus.gracePeriod.gracePeriodEndsAt).toLocaleString()
                    : 'your grace period expires'}
                </strong>
                . Please retry payment to restore uninterrupted automatic renewals.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              onClick={() => {
                setRetryError('');
                setRetrySuccess('');
                setRetryModalOpen(true);
              }}
              className="bg-[#F59E0B] hover:bg-[#F59E0B] text-white font-semibold text-xs h-9 px-4 rounded-xl"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry Payment Now
            </Button>
          </div>
        </div>
      )}

      {/* Past-Due Without Grace Period Warning Banner */}
      {!inGracePeriod && (subscription?.subscription?.status === 'past_due' || paymentStatus?.canRetry) && (
        <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-2.5 rounded-xl bg-[#EF4444]/15 text-[#EF4444] shrink-0 mt-0.5 border border-[#EF4444]/30">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Payment Failed – Pro Access Paused
                </h4>
                <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                  Past Due
                </span>
                {paymentStatus?.mandate?.type && (
                  <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]">
                    {paymentStatus.mandate.type}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                {paymentStatus?.latestFailure?.failureReason
                  ? `Reason: ${paymentStatus.latestFailure.failureReason}. `
                  : 'Your scheduled subscription payment could not be debited. '}
                Unlimited form creation is temporarily paused until payment is authorized.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              onClick={() => {
                setRetryError('');
                setRetrySuccess('');
                setRetryModalOpen(true);
              }}
              className="bg-[#EF4444] hover:bg-[#EF4444] text-white font-semibold text-xs h-9 px-4 rounded-xl"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry Payment
            </Button>
          </div>
        </div>
      )}

      {/* SaaS Subscription & Quota Card */}
      {subLoading ? (
        <div className="bg-[#FFFFFF] cf-card-interactive cf-shadow-soft rounded-2xl border border-[#E2E8F0] p-5 animate-pulse">
          <div className="h-4 w-32 bg-[#F1F5F9] rounded mb-3" />
          <div className="h-6 w-56 bg-[#F8FAFC] rounded mb-2" />
          <div className="h-2 w-full bg-[#F8FAFC] rounded" />
        </div>
      ) : subError ? (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-xl p-4 text-xs text-[#F59E0B] flex items-center justify-between">
          <span>{subError}</span>
          <Button size="sm" variant="ghost" onClick={fetchSubscription} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      ) : subscription ? (
        <div className="bg-[#FFFFFF] cf-card-interactive cf-shadow-soft rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 transition-colors duration-micro hover:border-[#E2E8F0]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left: Plan & Status */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <Badge
                  className={
                    isPro
                      ? 'bg-[#4F46E5]/12 text-[#4F46E5] border border-[#4F46E5]/25 font-semibold text-xs px-2.5 py-0.5'
                      : 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] font-semibold text-xs px-2.5 py-0.5'
                  }
                >
                  {isPro && <Sparkles className="h-3 w-3 mr-1 inline text-[#4F46E5]" />}
                  {subscription.plan?.name || (isPro ? 'Pro Plan' : 'Free Plan')}
                </Badge>

                {/* Status Badge */}
                <span
                  className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    subscription.subscription?.status === 'active'
                      ? 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/25'
                      : subscription.subscription?.status === 'pending'
                      ? 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/25'
                      : subscription.subscription?.status === 'past_due'
                      ? 'text-[#F59E0B] bg-[#F59E0B]/15 border-[#F59E0B]/30'
                      : subscription.subscription?.status === 'cancelled'
                      ? 'text-[#EF4444] bg-[#EF4444]/10 border-[#EF4444]/25'
                      : 'text-[#64748B] bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                      subscription.subscription?.status === 'active' ? 'bg-[#10B981] animate-pulse' : 'bg-current'
                    }`}
                  />
                  {subscription.subscription?.status === 'active'
                    ? 'Active'
                    : subscription.subscription?.status === 'pending'
                    ? 'Pending Payment'
                    : subscription.subscription?.status === 'past_due'
                    ? 'Past Due'
                    : subscription.subscription?.status === 'cancelled'
                    ? 'Cancelled'
                    : subscription.subscription?.status === 'expired'
                    ? 'Expired'
                    : subscription.subscription?.status || 'Active'}
                </span>

                {/* Billing Interval & Renewal Date */}
                <span className="text-[11px] text-[#64748B] font-medium">
                  · {subscription.plan?.billingInterval === 'year'
                    ? 'Yearly Plan'
                    : subscription.plan?.billingInterval === 'month'
                    ? 'Monthly Plan'
                    : 'Lifetime Access'}
                </span>

                {isPro && subscription.subscription?.currentPeriodEnd && (
                  <span className="text-[11px] text-[#64748B] font-medium">
                    · {subscription.subscription?.cancelAtPeriodEnd ? 'Expires' : 'Renews'}{' '}
                    {new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}
              </div>

              <h3 className="text-base font-display font-semibold text-[#0F172A]">
                {isPro ? 'Pro Workspace Active' : 'Lifetime Form Creation Quota'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {isPro
                  ? `Enjoy unlimited form creation and priority features · ${totalCount} total forms (${subscription.usage?.activeFormsCount ?? totalCount} active in workspace)`
                  : lifetimeFormsCreated === 0
                  ? `0 of ${formLimit} lifetime free forms created · All 5 forms remaining (${totalCount} active in workspace)`
                  : lifetimeFormsCreated === 4
                  ? `4 of ${formLimit} lifetime free forms created · Only 1 form remaining! (${totalCount} active in workspace)`
                  : lifetimeFormsCreated >= 5
                  ? `5 of ${formLimit} lifetime free forms created · 0 remaining. Form creation limit reached.`
                  : `${lifetimeFormsCreated} of ${formLimit} lifetime free forms created · ${remainingForms} forms remaining (${totalCount} active in workspace)`}
              </p>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              {(subscription.subscription?.status === 'past_due' || paymentStatus?.canRetry) && (
                <Button
                  size="sm"
                  onClick={() => {
                    setRetryError('');
                    setRetrySuccess('');
                    setRetryModalOpen(true);
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold h-9 rounded-xl shadow-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Retry Payment
                </Button>
              )}
              {!isPro ? (
                <Button
                  onClick={() => navigate('/pricing')}
                  size="sm"
                  className="text-xs font-semibold h-9 rounded-xl shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  Upgrade to Pro
                </Button>
              ) : (
                <>
                  {isManual && (
                    <Button
                      onClick={handleManualRenewal}
                      disabled={manualRenewing}
                      className="text-xs font-semibold h-9 rounded-xl shadow-xs"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${manualRenewing ? 'animate-spin' : ''}`} />
                      {manualRenewing ? 'Opening Checkout...' : 'Renew Pro (Manual)'}
                    </Button>
                  )}
                  <Link to="/pricing">
                    <Button variant="outline" size="sm" className="h-9 rounded-xl text-xs font-semibold">
                      Manage Subscription
                    </Button>
                  </Link>
                  {!isManual && subscription.subscription?.status === 'active' && !subscription.subscription?.cancelAtPeriodEnd && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelModalOpen(true)}
                      className="h-9 rounded-xl text-xs font-semibold border-[#EF4444]/35 text-[#EF4444] hover:text-[#EF4444] hover:bg-[#EF4444]/10"
                    >
                      Cancel Subscription
                    </Button>
                  )}
                </>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (!showHistory && subHistory.length === 0) {
                    fetchSubscriptionHistory();
                  }
                  setShowHistory((prev) => !prev);
                }}
                className="h-9 text-xs rounded-xl"
                title="Subscription History"
              >
                <History className="h-3.5 w-3.5 mr-1" />
                History
                {showHistory ? (
                  <ChevronUp className="h-3.5 w-3.5 ml-1" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 ml-1" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (!showPaymentHistory && payments.length === 0) {
                    fetchPayments(1, paymentStatusFilter);
                  }
                  setShowPaymentHistory((prev) => !prev);
                }}
                className="h-9 text-xs rounded-xl"
                title="Payment Invoices & Receipts"
              >
                <Receipt className="h-3.5 w-3.5 mr-1" />
                Payment History
                {showPaymentHistory ? (
                  <ChevronUp className="h-3.5 w-3.5 ml-1" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 ml-1" />
                )}
              </Button>
            </div>
          </div>

          {/* Progress bar and contextual banners for Free plan */}
          {!isPro && (
            <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
              <div className="flex justify-between text-[11px] font-semibold text-[#64748B] mb-1.5">
                <span>Lifetime Quota Usage</span>
                <span
                  className={`font-mono ${
                    lifetimeFormsCreated >= 5
                      ? 'text-[#EF4444] font-bold'
                      : lifetimeFormsCreated === 4
                      ? 'text-[#F59E0B] font-bold'
                      : 'text-[#0F172A]'
                  }`}
                >
                  {lifetimeFormsCreated} / {formLimit} Forms Used
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-panel rounded-full ${
                    lifetimeFormsCreated >= 5
                      ? 'bg-[#EF4444]'
                      : lifetimeFormsCreated === 4
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#4F46E5]'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((lifetimeFormsCreated / formLimit) * 100))}%`,
                  }}
                />
              </div>

              {lifetimeFormsCreated >= 5 ? (
                <div className="mt-3 p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#0F172A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Lifetime form creation limit reached (5/5 forms)</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        You have used all 5 free forms allowed on this account. Note: Deleting forms does not restore this quota. Upgrade to CloudForms Pro for unlimited form creations.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/pricing')}
                    className="bg-[#EF4444] hover:bg-[#EF4444] text-white text-xs h-8 px-3 rounded-lg shrink-0 font-semibold"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Upgrade to Pro
                  </Button>
                </div>
              ) : lifetimeFormsCreated === 4 ? (
                <div className="mt-3 p-2.5 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#0F172A] flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-[#F59E0B] shrink-0" />
                    <span className="text-[11px] text-[#64748B]">
                      <strong className="text-[#0F172A]">1 free form remaining.</strong> Note: Deleting forms does not restore lifetime quota.
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/pricing')}
                    className="text-xs h-7 px-2.5 rounded-lg border-[#F59E0B]/35 text-[#F59E0B] hover:bg-[#F59E0B]/15 font-semibold shrink-0"
                  >
                    View Pro Plans
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-[#64748B] mt-2 flex items-center">
                  <Info className="h-3.5 w-3.5 mr-1 text-[#64748B] shrink-0" />
                  The Free Plan provides 5 lifetime forms. Deleting a form does not restore your creation allowance.
                </p>
              )}
            </div>
          )}

          {/* Pro Subscription Details & Scheduled Cancellation Notice */}
          {isPro && (
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-3">
              {/* Subscription Lifecycle Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                <div>
                  <p className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider">Plan &amp; Interval</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {subscription.plan?.billingInterval === 'year' ? 'Pro Yearly' : 'Pro Monthly'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider">Started On</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {subscription.subscription?.currentPeriodStart
                      ? new Date(subscription.subscription.currentPeriodStart).toLocaleDateString()
                      : 'Active'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider">
                    {subscription.subscription?.cancelAtPeriodEnd || isManual ? 'Access Until' : 'Next Renewal'}
                  </p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {subscription.subscription?.currentPeriodEnd
                      ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'Continuous'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider">Billing Status</p>
                  <p className="font-semibold mt-0.5">
                    {subscription.subscription?.status === 'past_due' ? (
                      inGracePeriod ? (
                        <span className="text-[#F59E0B] font-semibold">Past Due (Grace Period)</span>
                      ) : (
                        <span className="text-[#EF4444] font-semibold">Past Due (Paused)</span>
                      )
                    ) : subscription.subscription?.cancelAtPeriodEnd ? (
                      <span className="text-[#F59E0B] font-semibold">Cancellation Scheduled</span>
                    ) : isManual ? (
                      <span className="text-[#0284C7] font-semibold">Manual Active</span>
                    ) : (
                      <span className="text-[#10B981] font-semibold">Auto-Renewing</span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider">Billing Method</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5 flex items-center">
                    {isManual ? (
                      <span className="text-[#0F172A] font-semibold">Manual (One-Time)</span>
                    ) : paymentStatus?.mandate?.type ? (
                      <>
                        {paymentStatus.mandate.type.includes('UPI') ? (
                          <Smartphone className="h-3.5 w-3.5 mr-1 text-[#10B981] inline shrink-0" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5 mr-1 text-[#0284C7] inline shrink-0" />
                        )}
                        <span className="truncate">{paymentStatus.mandate.type}</span>
                      </>
                    ) : (
                      'AutoPay Mandate'
                    )}
                  </p>
                </div>
              </div>

              {/* Scheduled Cancellation Notice Banner */}
              {subscription.subscription?.cancelAtPeriodEnd && (
                <div className="p-3.5 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#0F172A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start space-x-2.5">
                    <AlertCircle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Cancellation Scheduled</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Your Pro subscription will end on{' '}
                        <strong className="text-[#0F172A]">
                          {subscription.subscription?.currentPeriodEnd
                            ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                            : 'the end of your billing cycle'}
                        </strong>
                        {subscription.subscription?.currentPeriodEnd && (
                          <>
                            {' '}(
                            {Math.max(
                              0,
                              Math.ceil(
                                (new Date(subscription.subscription.currentPeriodEnd) - new Date()) /
                                  (1000 * 60 * 60 * 24)
                              )
                            )}{' '}
                            days remaining)
                          </>
                        )}
                        . You maintain full Pro access and unlimited form creations until this date. No further charges will occur.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Subscription History Section */}
          {showHistory && (
            <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[#0F172A] flex items-center">
                  <History className="h-3.5 w-3.5 mr-1 text-[#4F46E5]" />
                  Subscription &amp; Billing History
                </h4>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={fetchSubscriptionHistory}
                  disabled={historyLoading}
                  className="h-7 text-xs text-[#64748B] hover:text-[#0F172A]"
                >
                  {historyLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                  Refresh
                </Button>
              </div>

              {historyLoading && subHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#64748B]">Loading history...</div>
              ) : subHistory.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#64748B]">No subscription history recorded yet.</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Plan</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Billing</th>
                        <th className="py-2.5 px-3 font-semibold">Current Period</th>
                        <th className="py-2.5 px-3 font-semibold">Date Started</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {subHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                          <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                            {item.plan?.name || (item.billingInterval === 'year' ? 'Pro Yearly' : item.billingInterval === 'month' ? 'Pro Monthly' : 'Free Plan')}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                                item.status === 'active'
                                  ? 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/25'
                                  : item.status === 'pending'
                                  ? 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/25'
                                  : item.status === 'past_due'
                                  ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30'
                                  : item.status === 'cancelled'
                                  ? 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/25'
                                  : 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 capitalize text-[#0F172A]">
                            {item.billingInterval || 'lifetime'}
                          </td>
                          <td className="py-2.5 px-3 text-[#64748B] text-[11px]">
                            {item.currentPeriodStart
                              ? `${new Date(item.currentPeriodStart).toLocaleDateString()} – ${item.currentPeriodEnd ? new Date(item.currentPeriodEnd).toLocaleDateString() : 'Active'}`
                              : 'Lifetime'}
                          </td>
                          <td className="py-2.5 px-3 text-[#64748B] text-[11px]">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Payment History & Invoices Section */}
          {showPaymentHistory && (
            <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#0F172A] flex items-center">
                    <CreditCard className="h-3.5 w-3.5 mr-1.5 text-[#4F46E5]" />
                    Payment History &amp; Invoices
                  </h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Download official PDF payment receipts for your subscription transactions.
                  </p>
                </div>

                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <div className="flex items-center bg-[#F8FAFC] border border-[#E2E8F0] p-0.5 rounded-lg text-[11px] font-medium text-[#64748B]">
                    {['all', 'captured', 'failed', 'refunded'].map((statusKey) => (
                      <button
                        key={statusKey}
                        onClick={() => {
                          setPaymentStatusFilter(statusKey);
                          setPaymentPage(1);
                          fetchPayments(1, statusKey);
                        }}
                        className={`px-2.5 py-1 rounded-md capitalize transition-colors duration-micro cursor-pointer ${
                          paymentStatusFilter === statusKey
                            ? 'bg-[#F1F5F9] text-[#4F46E5] font-semibold'
                            : 'hover:text-[#0F172A]'
                        }`}
                      >
                        {statusKey}
                      </button>
                    ))}
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => fetchPayments(paymentPage, paymentStatusFilter)}
                    disabled={paymentsLoading}
                    className="h-7 text-xs text-[#64748B] hover:text-[#0F172A]"
                  >
                    {paymentsLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                    Refresh
                  </Button>
                </div>
              </div>

              {paymentsLoading && payments.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B] flex items-center justify-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                  <span>Loading payments...</span>
                </div>
              ) : paymentsError ? (
                <div className="p-3 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#F59E0B] flex items-center justify-between">
                  <span>{paymentsError}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => fetchPayments(paymentPage, paymentStatusFilter)}
                    className="h-6 text-xs"
                  >
                    Retry
                  </Button>
                </div>
              ) : payments.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B] bg-[#F8FAFC]/60 rounded-xl border border-dashed border-[#E2E8F0]">
                  <CreditCard className="h-8 w-8 text-[#64748B] mx-auto mb-2" />
                  <p className="font-semibold text-[#0F172A]">No payment records found</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {paymentStatusFilter !== 'all'
                      ? `No ${paymentStatusFilter} payments match the selected filter.`
                      : 'You have not made any subscription payments yet.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">Receipt / Reference</th>
                          <th className="py-2.5 px-3 font-semibold">Plan</th>
                          <th className="py-2.5 px-3 font-semibold">Amount</th>
                          <th className="py-2.5 px-3 font-semibold">Method</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                          <th className="py-2.5 px-3 font-semibold">Date</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Invoice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {payments.map((p) => (
                          <tr key={p.id} className="hover:bg-[#F1F5F9]/60 transition-colors duration-micro">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#0F172A]">{p.receiptNumber}</div>
                              <div className="text-[10px] text-[#64748B] font-mono">
                                {p.razorpayPaymentId || `REF-${p.id}`}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                              {p.plan?.name || 'Pro Subscription'}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#0F172A]">
                              {p.formattedAmount}
                            </td>
                            <td className="py-2.5 px-3 uppercase text-[#64748B] font-medium text-[11px]">
                              {p.method}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                                  p.status === 'captured'
                                    ? 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/25'
                                    : p.status === 'failed'
                                    ? 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/25'
                                    : p.status === 'refunded'
                                    ? 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]'
                                    : p.status === 'authorized'
                                    ? 'bg-[#0284C7]/10 text-[#0284C7] border-[#0284C7]/25'
                                    : 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                                    p.status === 'captured'
                                      ? 'bg-[#10B981]'
                                      : p.status === 'failed'
                                      ? 'bg-[#EF4444]'
                                      : p.status === 'refunded'
                                      ? 'bg-[#64748B]'
                                      : 'bg-current'
                                  }`}
                                />
                                {p.status}
                              </span>
                              {p.failureReason && (
                                <div className="text-[10px] text-[#EF4444] mt-0.5 max-w-xs truncate" title={p.failureReason}>
                                  {p.failureReason}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[#64748B] text-[11px]">
                              {new Date(p.capturedAt || p.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {p.invoiceAvailable ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleDownloadInvoice(p)}
                                  disabled={downloadingInvoiceId === p.id}
                                  className="h-7 px-2.5 text-xs font-semibold"
                                  title="Download PDF Payment Receipt"
                                >
                                  {downloadingInvoiceId === p.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                  ) : (
                                    <Download className="h-3 w-3 mr-1" />
                                  )}
                                  PDF
                                </Button>
                              ) : (
                                <span className="text-[#64748B] text-[11px] font-medium">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {paymentPagination.totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 text-xs text-[#64748B]">
                      <div>
                        Showing page <strong className="text-[#0F172A]">{paymentPagination.page}</strong> of{' '}
                        <strong className="text-[#0F172A]">{paymentPagination.totalPages}</strong> ({paymentPagination.total} total payments)
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const prev = Math.max(1, paymentPage - 1);
                            setPaymentPage(prev);
                            fetchPayments(prev, paymentStatusFilter);
                          }}
                          disabled={paymentPagination.page <= 1 || paymentsLoading}
                          className="h-7 px-2.5 text-xs"
                        >
                          <ChevronLeft className="h-3 w-3 mr-0.5" />
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const next = Math.min(paymentPagination.totalPages, paymentPage + 1);
                            setPaymentPage(next);
                            fetchPayments(next, paymentStatusFilter);
                          }}
                          disabled={paymentPagination.page >= paymentPagination.totalPages || paymentsLoading}
                          className="h-7 px-2.5 text-xs"
                        >
                          Next
                          <ChevronRight className="h-3 w-3 ml-0.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};

export default DashboardSubscriptionSection;
