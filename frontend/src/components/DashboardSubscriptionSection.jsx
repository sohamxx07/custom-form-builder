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
          <h2 className="text-lg font-bold text-[#19164B]">
            Subscription &amp; Pro Workspace
          </h2>
          <p className="text-xs text-[#5E5B85]">
            Plan status, form creation limits, billing schedule, and payment receipts.
          </p>
        </div>
      </div>

      {/* 72-Hour AutoPay Grace Period Warning Banner */}
      {inGracePeriod && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 border border-amber-300 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-2.5 rounded-xl bg-amber-200 text-amber-900 shrink-0 mt-0.5 border border-amber-300">
              <Clock className="h-5 w-5 text-amber-700" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h4 className="text-sm font-bold text-amber-950">
                  AutoPay Renewal Failed — 72-Hour Grace Period Active
                </h4>
                <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-300">
                  {remainingGraceHours}h Remaining
                </span>
                {paymentStatus?.mandate?.type && (
                  <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                    {paymentStatus.mandate.type}
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-800 mt-1">
                Your scheduled AutoPay renewal payment failed. Pro features and unlimited form creation remain fully active during this approved 72-hour grace period until{' '}
                <strong>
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
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-9 px-4 rounded-xl shadow-xs"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry Payment Now
            </Button>
          </div>
        </div>
      )}

      {/* Past-Due Without Grace Period Warning Banner */}
      {!inGracePeriod && (subscription?.subscription?.status === 'past_due' || paymentStatus?.canRetry) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-300 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0 mt-0.5 border border-rose-200">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h4 className="text-sm font-bold text-rose-950">
                  Payment Failed – Pro Access Paused
                </h4>
                <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                  Past Due
                </span>
                {paymentStatus?.mandate?.type && (
                  <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                    {paymentStatus.mandate.type}
                  </span>
                )}
              </div>
              <p className="text-xs text-rose-800 mt-1">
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
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs h-9 px-4 rounded-xl shadow-xs"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry Payment
            </Button>
          </div>
        </div>
      )}

      {/* SaaS Subscription & Quota Card */}
      {subLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs animate-pulse">
          <div className="h-4 w-32 bg-slate-200 rounded mb-3" />
          <div className="h-6 w-56 bg-slate-100 rounded mb-2" />
          <div className="h-2 w-full bg-slate-100 rounded" />
        </div>
      ) : subError ? (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 flex items-center justify-between">
          <span>{subError}</span>
          <Button size="sm" variant="ghost" onClick={fetchSubscription} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      ) : subscription ? (
        <div className="bg-white rounded-2xl border border-[#E3DCFF] p-5 sm:p-6 shadow-card transition-all hover:border-[#5428D8]/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left: Plan & Status */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <Badge
                  className={
                    isPro
                      ? 'bg-gradient-to-r from-[#5428D8] to-[#3978E8] text-white border-0 font-bold text-xs px-2.5 py-0.5 shadow-xs'
                      : 'bg-[#F1EEFF] text-[#5428D8] border-[#DDD6FE] font-bold text-xs px-2.5 py-0.5'
                  }
                >
                  {isPro && <Sparkles className="h-3 w-3 mr-1 inline" />}
                  {subscription.plan?.name || (isPro ? 'Pro Plan' : 'Free Plan')}
                </Badge>

                {/* Status Badge */}
                <span
                  className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    subscription.subscription?.status === 'active'
                      ? 'text-[#16A36A] bg-[#ECFDF5] border-[#16A36A]/25'
                      : subscription.subscription?.status === 'pending'
                      ? 'text-amber-700 bg-amber-50 border-amber-200'
                      : subscription.subscription?.status === 'past_due'
                      ? 'text-orange-700 bg-orange-50 border-orange-200'
                      : subscription.subscription?.status === 'cancelled'
                      ? 'text-rose-700 bg-rose-50 border-rose-200'
                      : 'text-[#5E5B85] bg-[#FAF9FF] border-[#E3DCFF]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                      subscription.subscription?.status === 'active' ? 'bg-[#16A36A] animate-pulse' : 'bg-current'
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
                <span className="text-[11px] text-[#5E5B85] font-medium">
                  · {subscription.plan?.billingInterval === 'year'
                    ? 'Yearly Plan'
                    : subscription.plan?.billingInterval === 'month'
                    ? 'Monthly Plan'
                    : 'Lifetime Access'}
                </span>

                {isPro && subscription.subscription?.currentPeriodEnd && (
                  <span className="text-[11px] text-[#5E5B85] font-medium">
                    · {subscription.subscription?.cancelAtPeriodEnd ? 'Expires' : 'Renews'}{' '}
                    {new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-[#19164B]">
                {isPro ? 'Pro Workspace Active' : 'Lifetime Form Creation Quota'}
              </h3>
              <p className="text-xs text-[#5E5B85]">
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
                      className="h-9 rounded-xl text-xs font-semibold border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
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
            <div className="mt-4 pt-3 border-t border-[#F1EEFF]">
              <div className="flex justify-between text-[11px] font-semibold text-[#5E5B85] mb-1.5">
                <span>Lifetime Quota Usage</span>
                <span
                  className={
                    lifetimeFormsCreated >= 5
                      ? 'text-rose-600 font-bold'
                      : lifetimeFormsCreated === 4
                      ? 'text-amber-600 font-bold'
                      : 'text-[#19164B]'
                  }
                >
                  {lifetimeFormsCreated} / {formLimit} Forms Used
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#F1EEFF] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    lifetimeFormsCreated >= 5
                      ? 'bg-rose-500'
                      : lifetimeFormsCreated === 4
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-[#5428D8] to-[#3978E8]'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((lifetimeFormsCreated / formLimit) * 100))}%`,
                  }}
                />
              </div>

              {lifetimeFormsCreated >= 5 ? (
                <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Lifetime form creation limit reached (5/5 forms)</p>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        You have used all 5 free forms allowed on this account. Note: Deleting forms does not restore this quota. Upgrade to CloudForms Pro for unlimited form creations.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/pricing')}
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs h-8 px-3 rounded-lg shrink-0 font-semibold shadow-xs"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Upgrade to Pro
                  </Button>
                </div>
              ) : lifetimeFormsCreated === 4 ? (
                <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span className="text-[11px]">
                      <strong>1 free form remaining.</strong> Note: Deleting forms does not restore lifetime quota.
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/pricing')}
                    className="text-xs h-7 px-2.5 rounded-lg border-amber-300 text-amber-900 hover:bg-amber-100 font-semibold shrink-0"
                  >
                    View Pro Plans
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 mt-2 flex items-center">
                  <Info className="h-3.5 w-3.5 mr-1 text-slate-400 shrink-0" />
                  The Free Plan provides 5 lifetime forms. Deleting a form does not restore your creation allowance.
                </p>
              )}
            </div>
          )}

          {/* Pro Subscription Details & Scheduled Cancellation Notice */}
          {isPro && (
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
              {/* Subscription Lifecycle Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Plan &amp; Interval</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {subscription.plan?.billingInterval === 'year' ? 'Pro Yearly' : 'Pro Monthly'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Started On</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {subscription.subscription?.currentPeriodStart
                      ? new Date(subscription.subscription.currentPeriodStart).toLocaleDateString()
                      : 'Active'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    {subscription.subscription?.cancelAtPeriodEnd || isManual ? 'Access Until' : 'Next Renewal'}
                  </p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {subscription.subscription?.currentPeriodEnd
                      ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'Continuous'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Billing Status</p>
                  <p className="font-semibold mt-0.5">
                    {subscription.subscription?.status === 'past_due' ? (
                      inGracePeriod ? (
                        <span className="text-amber-600 font-bold">Past Due (Grace Period)</span>
                      ) : (
                        <span className="text-rose-600 font-bold">Past Due (Paused)</span>
                      )
                    ) : subscription.subscription?.cancelAtPeriodEnd ? (
                      <span className="text-amber-600 font-bold">Cancellation Scheduled</span>
                    ) : isManual ? (
                      <span className="text-indigo-600 font-bold">Manual Active</span>
                    ) : (
                      <span className="text-emerald-600 font-bold">Auto-Renewing</span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Billing Method</p>
                  <p className="font-semibold text-slate-800 mt-0.5 flex items-center">
                    {isManual ? (
                      <span className="text-slate-800 font-semibold">Manual (One-Time)</span>
                    ) : paymentStatus?.mandate?.type ? (
                      <>
                        {paymentStatus.mandate.type.includes('UPI') ? (
                          <Smartphone className="h-3.5 w-3.5 mr-1 text-emerald-600 inline shrink-0" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5 mr-1 text-indigo-600 inline shrink-0" />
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
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start space-x-2.5">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Cancellation Scheduled</p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        Your Pro subscription will end on{' '}
                        <strong>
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
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 flex items-center">
                  <History className="h-3.5 w-3.5 mr-1 text-[#4F46E5]" />
                  Subscription &amp; Billing History
                </h4>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={fetchSubscriptionHistory}
                  disabled={historyLoading}
                  className="h-7 text-xs text-slate-500 hover:text-slate-800"
                >
                  {historyLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                  Refresh
                </Button>
              </div>

              {historyLoading && subHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading history...</div>
              ) : subHistory.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">No subscription history recorded yet.</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200/80">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Plan</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Billing</th>
                        <th className="py-2.5 px-3 font-semibold">Current Period</th>
                        <th className="py-2.5 px-3 font-semibold">Date Started</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {subHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {item.plan?.name || (item.billingInterval === 'year' ? 'Pro Yearly' : item.billingInterval === 'month' ? 'Pro Monthly' : 'Free Plan')}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                item.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : item.status === 'pending'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : item.status === 'past_due'
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                  : item.status === 'cancelled'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 capitalize text-slate-600">
                            {item.billingInterval || 'lifetime'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                            {item.currentPeriodStart
                              ? `${new Date(item.currentPeriodStart).toLocaleDateString()} – ${item.currentPeriodEnd ? new Date(item.currentPeriodEnd).toLocaleDateString() : 'Active'}`
                              : 'Lifetime'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400 text-[11px]">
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
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 flex items-center">
                    <CreditCard className="h-3.5 w-3.5 mr-1.5 text-[#4F46E5]" />
                    Payment History &amp; Invoices
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Download official PDF payment receipts for your subscription transactions.
                  </p>
                </div>

                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-medium text-slate-600">
                    {['all', 'captured', 'failed', 'refunded'].map((statusKey) => (
                      <button
                        key={statusKey}
                        onClick={() => {
                          setPaymentStatusFilter(statusKey);
                          setPaymentPage(1);
                          fetchPayments(1, statusKey);
                        }}
                        className={`px-2.5 py-1 rounded-md capitalize transition-all ${
                          paymentStatusFilter === statusKey
                            ? 'bg-white text-slate-900 font-bold shadow-xs'
                            : 'hover:text-slate-900'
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
                    className="h-7 text-xs text-slate-500 hover:text-slate-800"
                  >
                    {paymentsLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                    Refresh
                  </Button>
                </div>
              </div>

              {paymentsLoading && payments.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                  <span>Loading payments...</span>
                </div>
              ) : paymentsError ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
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
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                  <CreditCard className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-600">No payment records found</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {paymentStatusFilter !== 'all'
                      ? `No ${paymentStatusFilter} payments match the selected filter.`
                      : 'You have not made any subscription payments yet.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-200/80">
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
                      <tbody className="divide-y divide-slate-100">
                        {payments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900">{p.receiptNumber}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {p.razorpayPaymentId || `REF-${p.id}`}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">
                              {p.plan?.name || 'Pro Subscription'}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">
                              {p.formattedAmount}
                            </td>
                            <td className="py-2.5 px-3 uppercase text-slate-600 font-medium text-[11px]">
                              {p.method}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                  p.status === 'captured'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : p.status === 'failed'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : p.status === 'refunded'
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : p.status === 'authorized'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                                    p.status === 'captured'
                                      ? 'bg-emerald-500'
                                      : p.status === 'failed'
                                      ? 'bg-rose-500'
                                      : p.status === 'refunded'
                                      ? 'bg-purple-500'
                                      : 'bg-current'
                                  }`}
                                />
                                {p.status}
                              </span>
                              {p.failureReason && (
                                <div className="text-[10px] text-rose-600 mt-0.5 max-w-xs truncate" title={p.failureReason}>
                                  {p.failureReason}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                              {new Date(p.capturedAt || p.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {p.invoiceAvailable ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDownloadInvoice(p)}
                                  disabled={downloadingInvoiceId === p.id}
                                  className="h-7 px-2.5 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 border-indigo-200 font-semibold"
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
                                <span className="text-slate-400 text-[11px] font-medium">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {paymentPagination.totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                      <div>
                        Showing page <strong className="text-slate-800">{paymentPagination.page}</strong> of{' '}
                        <strong className="text-slate-800">{paymentPagination.totalPages}</strong> ({paymentPagination.total} total payments)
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
