import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import DashboardAnalyticsStrip from '../components/dashboard/DashboardAnalyticsStrip';
import DashboardSubscriptionSection from '../components/DashboardSubscriptionSection';
import { subscriptionService } from '../services/subscriptionService';
import { paymentService } from '../services/paymentService';
import { loadRazorpay } from '../utils/loadRazorpay';
import ProWelcomeOverlay from '../components/ProWelcomeOverlay';
import {
  hasCelebratedProActivation,
  markProActivationCelebrated,
  getPendingWebhookConfirmation,
  clearPendingWebhookConfirmation,
} from '../utils/proCelebration';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Tooltip } from '@/components/ui/tooltip';
import {
  Plus,
  FileText,
  CheckCircle2,
  Clock,
  Settings2,
  BarChart3,
  Edit,
  Trash2,
  Copy,
  Check,
  FolderOpen,
  Palette,
  Sparkles,
  AlertCircle,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Info,
  ArrowRight,
  RefreshCw,
  MoreVertical,
  Inbox,
  Send,
  Layers,
} from 'lucide-react';

const FORMS_PER_PAGE = 6;

const ROW_ICON_TONES = [
  { bg: 'bg-[#45CDBB]/12', text: 'text-[#45CDBB]', border: 'border-[#45CDBB]/25' },
  { bg: 'bg-[#6D9EFF]/12', text: 'text-[#6D9EFF]', border: 'border-[#6D9EFF]/25' },
  { bg: 'bg-[#1B293B]', text: 'text-[#F4F7FB]', border: 'border-[#29374A]' },
];

function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60 * 1000) return 'Just now';
  const mins = Math.floor(diffMs / (60 * 1000));
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return date.toLocaleDateString();
}

const Dashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Forms state
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [formsPage, setFormsPage] = useState(1);
  const [activeNavSection, setActiveNavSection] = useState('overview');

  // Subscription state
  const [subscription, setSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(true);
  const [subError, setSubError] = useState('');
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  // Subscription payment & mandate state
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentStatusLoading, setPaymentStatusLoading] = useState(false);
  const [retryModalOpen, setRetryModalOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');
  const [retrySuccess, setRetrySuccess] = useState('');

  // Cancellation modal state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [cancelSuccess, setCancelSuccess] = useState('');

  // Subscription history state
  const [subHistory, setSubHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Payment history & invoice state
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState('');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentLimit] = useState(5);
  const [paymentPagination, setPaymentPagination] = useState({ total: 0, page: 1, limit: 5, totalPages: 1 });
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);

  // Delete modal & clipboard state
  const [formToDelete, setFormToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [proWelcome, setProWelcome] = useState({
    open: false,
    planName: '',
    billingMethod: 'manual',
    validUntil: null,
  });

  const triggerProWelcomeIfVerified = (verifiedData, fallbackPlanName, fallbackMethod) => {
    if (!verifiedData?.isPro || verifiedData?.status !== 'active') return;
    const keyPayload = {
      subscriptionId: verifiedData.subscriptionId,
      paymentId: verifiedData.paymentId,
      currentPeriodEnd: verifiedData.currentPeriodEnd,
    };
    if (hasCelebratedProActivation(keyPayload)) return;
    markProActivationCelebrated(keyPayload);
    setProWelcome({
      open: true,
      planName: verifiedData?.plan?.name || fallbackPlanName || 'CloudForms Pro',
      billingMethod: verifiedData?.billingMethod || fallbackMethod || 'manual',
      validUntil: verifiedData?.currentPeriodEnd || null,
    });
  };

  const fetchForms = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/forms');
      setForms(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch forms.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscription = async () => {
    setSubLoading(true);
    setSubError('');
    try {
      const response = await api.get('/subscriptions/current');
      const subPayload = response.data.data || null;
      setSubscription(subPayload);

      // Handle delayed webhook confirmation if user navigated from checkout while awaiting confirmation
      const pendingWebhook = getPendingWebhookConfirmation();
      if (
        pendingWebhook &&
        subPayload?.subscription?.isPro &&
        subPayload?.subscription?.status === 'active'
      ) {
        clearPendingWebhookConfirmation();
        triggerProWelcomeIfVerified(
          {
            subscriptionId: subPayload.subscription.id,
            status: subPayload.subscription.status,
            isPro: true,
            billingMethod: subPayload.subscription.billingMethod || pendingWebhook.billingMethod,
            currentPeriodEnd: subPayload.subscription.currentPeriodEnd,
            plan: subPayload.plan,
          },
          pendingWebhook.planName,
          pendingWebhook.billingMethod
        );
      }

      fetchPaymentStatus();
    } catch (err) {
      console.error('Failed to fetch subscription:', err);
      setSubError(err.response?.data?.message || 'Could not load subscription details.');
    } finally {
      setSubLoading(false);
    }
  };

  const fetchPaymentStatus = async () => {
    setPaymentStatusLoading(true);
    try {
      const statusData = await subscriptionService.getPaymentStatus();
      setPaymentStatus(statusData || null);
    } catch (err) {
      console.warn('Failed to fetch payment status:', err);
    } finally {
      setPaymentStatusLoading(false);
    }
  };

  const handleRetryPayment = async () => {
    setRetrying(true);
    setRetryError('');
    setRetrySuccess('');
    try {
      const retryRes = await subscriptionService.retryPayment({
        subscriptionId: paymentStatus?.subscriptionId || subscription?.subscription?.id,
      });
      const { checkout } = retryRes;

      if (!checkout || !checkout.subscriptionId || !checkout.key) {
        throw new Error('Incomplete retry checkout parameters returned by gateway.');
      }

      const isLoaded = await loadRazorpay();
      if (!isLoaded || typeof window.Razorpay === 'undefined') {
        throw new Error('Unable to initialize Razorpay checkout modal. Please check your internet connection.');
      }

      const options = {
        key: checkout.key,
        subscription_id: checkout.subscriptionId,
        subscription_card_change: true,
        name: checkout.name || 'CloudForms',
        description: checkout.description || 'CloudForms Subscription Recovery',
        image: '/logo.png',
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        handler: async (response) => {
          try {
            const verifiedData = await subscriptionService.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });
            setRetrySuccess('Payment verified successfully! Your Pro subscription has been restored.');
            await fetchSubscription();
            await fetchPaymentStatus();
            fetchPayments(1, paymentStatusFilter);
            setRetryModalOpen(false);
            setRetrySuccess('');
            triggerProWelcomeIfVerified(verifiedData, subscription?.plan?.name || 'CloudForms Pro', 'autopay');
          } catch (verifyErr) {
            console.error('Retry payment verification failed:', verifyErr);
            setRetryError(
              verifyErr.response?.data?.message ||
                'Payment was received but verification failed. Please contact support.'
            );
          } finally {
            setRetrying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setRetrying(false);
          },
        },
        theme: {
          color: '#635BDB',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        setRetryError(resp.error?.description || 'Payment retry failed. Please try again.');
        setRetrying(false);
      });
      rzp.open();
    } catch (err) {
      setRetrying(false);
      const msg = err.response?.data?.message || err.message || 'Failed to initiate payment retry';
      setRetryError(msg);
    }
  };

  const [manualRenewing, setManualRenewing] = useState(false);
  const handleManualRenewal = async () => {
    setManualRenewing(true);
    try {
      const planCode = subscription?.plan?.code || 'pro_monthly';
      const orderRes = await subscriptionService.createManualOrder(planCode);
      const { checkout } = orderRes;

      const isLoaded = await loadRazorpay();
      if (!isLoaded || typeof window.Razorpay === 'undefined') {
        throw new Error('Could not load payment gateway checkout.');
      }

      const options = {
        key: checkout.key,
        order_id: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency || 'INR',
        name: checkout.name || 'CloudForms',
        description: 'CloudForms Pro - Manual Renewal',
        image: '/logo.png',
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        handler: async (response) => {
          try {
            const verifiedData = await subscriptionService.verifyManualPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planCode,
            });
            await fetchSubscription();
            await fetchPayments(1, paymentStatusFilter);
            triggerProWelcomeIfVerified(verifiedData, subscription?.plan?.name || 'CloudForms Pro', 'manual');
          } catch (verifyErr) {
            toast.error(verifyErr.response?.data?.message || 'Payment signature verification failed.');
          } finally {
            setManualRenewing(false);
          }
        },
        modal: {
          ondismiss: () => setManualRenewing(false),
        },
        theme: { color: '#635BDB' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Renewal payment failed.');
        setManualRenewing(false);
      });
      rzp.open();
    } catch (err) {
      setManualRenewing(false);
      toast.error(err.response?.data?.message || err.message || 'Failed to start manual renewal.');
    }
  };

  const fetchSubscriptionHistory = async () => {
    setHistoryLoading(true);
    try {
      const historyData = await subscriptionService.getSubscriptionHistory();
      setSubHistory(historyData || []);
    } catch (err) {
      console.error('Failed to fetch subscription history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchPayments = async (page = paymentPage, status = paymentStatusFilter) => {
    setPaymentsLoading(true);
    setPaymentsError('');
    try {
      const params = { page, limit: paymentLimit };
      if (status && status !== 'all') {
        params.status = status;
      }
      const data = await paymentService.getPaymentHistory(params);
      setPayments(data?.payments || []);
      setPaymentPagination(data?.pagination || { total: 0, page: 1, limit: paymentLimit, totalPages: 1 });
    } catch (err) {
      console.error('Failed to fetch payments:', err);
      setPaymentsError(err.response?.data?.message || 'Could not load payment history.');
    } finally {
      setPaymentsLoading(false);
    }
  };

  const handleDownloadInvoice = async (payment) => {
    if (!payment || payment.status !== 'captured') return;
    setDownloadingInvoiceId(payment.id);
    try {
      await paymentService.downloadInvoice(payment.id, payment.receiptNumber);
      toast.success('Receipt PDF downloaded.');
    } catch (err) {
      console.error('Failed to download invoice:', err);
      toast.error(err.response?.data?.message || 'Failed to download receipt PDF. Please try again.');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handleCancelSubscription = async () => {
    setCancelling(true);
    setCancelError('');
    setCancelSuccess('');
    try {
      const res = await subscriptionService.cancelSubscription({ cancelAtCycleEnd: true });
      setCancelSuccess(
        res?.message ||
          'Your subscription has been scheduled for cancellation. Full Pro features remain active until the end of your billing cycle.'
      );
      await fetchSubscription();
      if (showHistory) {
        await fetchSubscriptionHistory();
      }
      setTimeout(() => {
        setCancelModalOpen(false);
        setCancelSuccess('');
      }, 2000);
    } catch (err) {
      console.error('Cancellation failed:', err);
      setCancelError(
        err.response?.data?.message || 'Failed to cancel subscription. Please contact support.'
      );
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    fetchForms();
    fetchSubscription();
    fetchSubscriptionHistory();
    fetchPaymentStatus();
  }, []);

  const confirmDelete = async () => {
    if (!formToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/forms/${formToDelete.id}`);
      const deletedTitle = formToDelete.title;
      setForms((prev) => prev.filter((f) => f.id !== formToDelete.id));
      setFormToDelete(null);
      fetchSubscription();
      toast.success(`"${deletedTitle}" was permanently deleted.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete form.');
    } finally {
      setDeleting(false);
    }
  };

  const copyShareLink = (form) => {
    if (!form.slug) return;
    const url = `${window.location.origin}/public/forms/${form.slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form.id);
      toast.success('Public share link copied to clipboard.');
      setTimeout(() => setCopiedId(null), 2500);
    });
  };

  // Real API-backed metrics
  const totalCount = forms.length;
  const publishedCount = forms.filter((f) => f.status === 'published').length;
  const draftCount = forms.filter((f) => f.status !== 'published').length;
  const totalResponsesCount = forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0);
  const respondedFormsCount = forms.filter((f) => Number(f.responseCount || 0) > 0).length;
  const publishRatePct = totalCount > 0 ? Math.round((publishedCount / totalCount) * 100) : 0;

  // Non-intrusive first response milestone notification (fires once per browser profile)
  useEffect(() => {
    if (!loading && totalResponsesCount > 0) {
      try {
        if (!window.localStorage.getItem('cf_milestone_first_response')) {
          window.localStorage.setItem('cf_milestone_first_response', '1');
          toast.success('Milestone: You received your first response! Open Responses to inspect or export .xlsx.');
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [loading, totalResponsesCount]);

  const recentActivityForms = useMemo(
    () =>
      [...forms]
        .sort((a, b) => {
          const aDate = new Date(a.lastResponseAt || a.updatedAt || a.createdAt).getTime();
          const bDate = new Date(b.lastResponseAt || b.updatedAt || b.createdAt).getTime();
          return bDate - aDate;
        })
        .slice(0, 5),
    [forms]
  );

  // Subscription helpers
  const isPro = subscription?.subscription?.isPro ?? false;
  const canCreateForm = subscription?.usage?.canCreateForm ?? true;
  const lifetimeFormsCreated = subscription?.usage?.lifetimeFormsCreated ?? 0;
  const formLimit = subscription?.plan?.formLimit ?? 5;
  const remainingForms = subscription?.usage?.remainingForms ?? 5;
  const isManual = subscription?.subscription?.billingMethod === 'manual';
  const inGracePeriod = Boolean(paymentStatus?.gracePeriod?.inGracePeriod || subscription?.subscription?.inGracePeriod);
  const remainingGraceHours = paymentStatus?.gracePeriod?.remainingHours || 72;

  // Filtered forms
  const filteredForms = useMemo(
    () =>
      forms.filter((form) => {
        const matchesQuery =
          form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (form.description && form.description.toLowerCase().includes(searchQuery.toLowerCase()));

        if (!matchesQuery) return false;

        if (statusFilter === 'published') return form.status === 'published';
        if (statusFilter === 'draft') return form.status !== 'published';
        return true;
      }),
    [forms, searchQuery, statusFilter]
  );

  const totalFormPages = Math.max(1, Math.ceil(filteredForms.length / FORMS_PER_PAGE));

  useEffect(() => {
    setFormsPage(1);
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    if (formsPage > totalFormPages) {
      setFormsPage(totalFormPages);
    }
  }, [formsPage, totalFormPages]);

  const paginatedForms = useMemo(() => {
    const start = (formsPage - 1) * FORMS_PER_PAGE;
    return filteredForms.slice(start, start + FORMS_PER_PAGE);
  }, [filteredForms, formsPage]);

  const scrollToSection = (sectionKey, elementId) => {
    setActiveNavSection(sectionKey);
    if (!elementId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setTimeout(() => {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleOpenPaymentHistorySection = () => {
    setShowPaymentHistory(true);
    if (payments.length === 0) {
      fetchPayments(1, 'all');
    }
    scrollToSection('payments', 'subscription-section');
  };

  const firstName = (user?.name || 'Creator').split(' ')[0];

  const dashboardSidebarFilters = (
    <div className="space-y-1">
      <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400/90 mb-1.5">
        Quick Filter
      </p>

      <button
        type="button"
        onClick={() => {
          setStatusFilter('all');
          scrollToSection('forms', 'my-forms');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold border border-[#29374A]'
            : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5 text-[#45CDBB]" />
          All Forms
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#0B1220] text-[#F4F7FB] border border-[#29374A] tabular-nums">
          {totalCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setStatusFilter('published');
          scrollToSection('forms', 'my-forms');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-[#35C98A]/12 text-[#35C98A] font-semibold border border-[#35C98A]/25'
            : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#35C98A]" />
          Published
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#0B1220] text-[#F4F7FB] border border-[#29374A] tabular-nums">
          {publishedCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setStatusFilter('draft');
          scrollToSection('forms', 'my-forms');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-[#45CDBB]/12 text-[#45CDBB] font-semibold border border-[#45CDBB]/25'
            : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B]/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#E9B45B]" />
          Drafts
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#0B1220] text-[#F4F7FB] border border-[#29374A] tabular-nums">
          {draftCount}
        </span>
      </button>
    </div>
  );

  return (
    <WorkspaceShell
      variant="dashboard"
      pageTitle="Dashboard"
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search forms, descriptions..."
      subscriptionData={subscription}
      sidebarExtra={dashboardSidebarFilters}
      dashboardNav={{
        totalFormsCount: totalCount,
        totalResponsesCount,
        activeSection: activeNavSection,
        onScrollTop: () => scrollToSection('overview', null),
        onJumpToForms: () => scrollToSection('forms', 'my-forms'),
        onJumpToResponses: () => scrollToSection('responses', 'responses-analytics'),
        onOpenPaymentHistory: handleOpenPaymentHistorySection,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* HERO WELCOME BANNER */}
        <section
          aria-label="Workspace overview banner"
          className="relative overflow-hidden rounded-xl border border-[#29374A] bg-gradient-to-br from-[#151F30] via-[#101A2B] to-[#0B1220] px-6 py-6 sm:px-7 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-12 h-48 w-48 rounded-full blur-3xl opacity-20"
            style={{ background: 'radial-gradient(circle, rgba(69,205,187,0.45) 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full blur-3xl opacity-15"
            style={{ background: 'radial-gradient(circle, rgba(109,158,255,0.35) 0%, transparent 70%)' }}
          />

          <div className="relative space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap text-xs text-[#9AA9BC]">
              <span className="font-medium">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </span>
              <span aria-hidden="true" className="text-[#9AA9BC]">•</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1B293B] border border-[#29374A] text-[11px] font-semibold text-[#45CDBB]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPro ? 'bg-[#35C98A]' : 'bg-[#45CDBB]'
                  }`}
                />
                {isPro ? 'Pro Workspace' : 'Free Plan'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[#F4F7FB] leading-tight">
              Welcome back, {firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-[#9AA9BC]">
              Overview of your forms, live respondent submissions, and workspace capacity.
            </p>
          </div>

          <div className="relative flex items-center flex-wrap gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => scrollToSection('analytics', 'analytics-strip')}
              className="h-9 px-3.5 text-xs font-semibold"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#45CDBB]" />
              <span>View Analytics</span>
            </Button>

            <Link to="/pricing">
              <Button variant="outline" className="h-9 px-3.5 text-xs font-semibold">
                <CreditCard className="h-3.5 w-3.5 text-[#6D9EFF]" />
                <span>Plans &amp; Billing</span>
              </Button>
            </Link>

            {canCreateForm ? (
              <Link to="/forms/new">
                <Button className="h-9 px-4 text-xs font-semibold">
                  <Plus className="h-4 w-4" />
                  <span>Create New Form</span>
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => navigate('/pricing')}
                className="h-9 px-4 text-xs font-semibold"
              >
                <Sparkles className="h-4 w-4" />
                <span>Upgrade to Pro</span>
              </Button>
            )}
          </div>
        </section>

        {/* Form Statistics Cards */}
        <section aria-label="Workspace key statistics">
          {error && (
            <div className="mb-4 bg-[#EF747B]/10 border border-[#EF747B]/30 text-[#F4F7FB] px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#EF747B]" />
                <span>{error}</span>
              </div>
              <Button size="sm" variant="outline" onClick={fetchForms} className="h-8 text-xs self-start sm:self-auto">
                Retry
              </Button>
            </div>
          )}

          <div className="bg-[#151F30] rounded-xl border border-[#29374A] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#29374A]">
            {/* KPI 1: Total Forms */}
            <div className="px-6 py-5 space-y-2 hover:bg-[#1B293B]/40 transition-colors duration-micro rounded-t-xl sm:rounded-tr-none sm:rounded-l-xl">
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#F4F7FB] tracking-tight tabular-nums">
                  {loading ? '—' : totalCount}
                </p>
                {!loading && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#45CDBB]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#45CDBB]" />
                    {publishedCount} live
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA9BC]">
                <FileText className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
                <span>Total Forms</span>
              </div>
              <p className="text-[11px] text-[#9AA9BC] truncate">
                {loading ? 'Loading workspace...' : `${publishedCount} published · ${draftCount} draft`}
              </p>
            </div>

            {/* KPI 2: Total Responses */}
            <div className="px-6 py-5 space-y-2 hover:bg-[#1B293B]/40 transition-colors duration-micro">
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#F4F7FB] tracking-tight tabular-nums">
                  {loading ? '—' : totalResponsesCount.toLocaleString()}
                </p>
                {!loading && totalResponsesCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D9EFF]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#6D9EFF]" />
                    {respondedFormsCount} active
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA9BC]">
                <Inbox className="h-3.5 w-3.5 text-[#6D9EFF] shrink-0" />
                <span>Total Responses</span>
              </div>
              <p className="text-[11px] text-[#9AA9BC] truncate">
                {loading
                  ? 'Syncing counts...'
                  : respondedFormsCount > 0
                  ? `Across ${respondedFormsCount} ${respondedFormsCount === 1 ? 'form' : 'forms'}`
                  : 'No submissions yet'}
              </p>
            </div>

            {/* KPI 3: Published Forms */}
            <div className="px-6 py-5 space-y-2 hover:bg-[#1B293B]/40 transition-colors duration-micro">
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#F4F7FB] tracking-tight tabular-nums">
                  {loading ? '—' : publishedCount}
                </p>
                {!loading && totalCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#35C98A]/12 border border-[#35C98A]/25 px-2 py-0.5 text-[10px] font-mono font-semibold text-[#35C98A] tabular-nums">
                    {publishRatePct}% live
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA9BC]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#35C98A] shrink-0" />
                <span>Published Forms</span>
              </div>
              <p className="text-[11px] text-[#9AA9BC] truncate">
                {loading ? 'Checking status...' : totalCount > 0 ? 'Publicly collecting entries' : 'Ready to publish'}
              </p>
            </div>

            {/* KPI 4: Drafts & Plan Capacity */}
            <div className="px-6 py-5 space-y-2 hover:bg-[#1B293B]/40 transition-colors duration-micro rounded-b-xl sm:rounded-bl-none sm:rounded-r-xl">
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#F4F7FB] tracking-tight tabular-nums">
                  {loading ? '—' : draftCount}
                </p>
                <span className="inline-flex items-center rounded-full bg-[#1B293B] border border-[#29374A] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#9AA9BC]">
                  {isPro ? 'Unlimited' : `${remainingForms}/${formLimit} left`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA9BC]">
                <Layers className="h-3.5 w-3.5 text-[#E9B45B] shrink-0" />
                <span>Draft Forms</span>
              </div>
              <p className="text-[11px] text-[#9AA9BC] truncate">
                {subLoading
                  ? 'Checking quota...'
                  : isPro
                  ? 'Unlimited Pro quota'
                  : `${remainingForms} of ${formLimit} free slots left`}
              </p>
            </div>
          </div>
        </section>

        {/* Analytics Overview, Top Forms & Response Summary */}
        <div id="analytics-strip">
          <DashboardAnalyticsStrip
            forms={forms}
            loading={loading}
            onViewAllForms={() => {
              setStatusFilter('all');
              scrollToSection('forms', 'my-forms');
            }}
          />
        </div>

        {/* MAIN WORKSPACE ROW: My Forms Table + Responses & Recent Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Forms Management Section */}
          <section
            id="my-forms"
            aria-label="My Forms Table"
            className="xl:col-span-8 bg-[#151F30] rounded-xl border border-[#29374A] p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F7FB]">
                  My Forms{' '}
                  <span className="text-xs font-mono font-semibold text-[#9AA9BC] ml-1">
                    ({filteredForms.length})
                  </span>
                </h2>
                <p className="text-[11px] text-[#9AA9BC]">
                  Edit fields, preview themes, publish links, and inspect responses.
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2">
                {/* Status Tabs */}
                <div className="flex items-center bg-[#0B1220] border border-[#29374A] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-[#1B293B] text-[#45CDBB] font-semibold border border-[#29374A]'
                        : 'text-[#9AA9BC] hover:text-[#F4F7FB] border border-transparent'
                    }`}
                  >
                    All ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('published')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                      statusFilter === 'published'
                        ? 'bg-[#35C98A]/15 text-[#35C98A] font-semibold border border-[#35C98A]/25'
                        : 'text-[#9AA9BC] hover:text-[#F4F7FB] border border-transparent'
                    }`}
                  >
                    Published ({publishedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('draft')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-micro cursor-pointer ${
                      statusFilter === 'draft'
                        ? 'bg-[#E9B45B]/15 text-[#E9B45B] font-semibold border border-[#E9B45B]/25'
                        : 'text-[#9AA9BC] hover:text-[#F4F7FB] border border-transparent'
                    }`}
                  >
                    Drafts ({draftCount})
                  </button>
                </div>

                <Link to={canCreateForm ? '/forms/new' : '/pricing'}>
                  <Button
                    size="sm"
                    className="h-8 px-3 text-xs font-semibold rounded-lg"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Create Form
                  </Button>
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-lg bg-[#0B1220] border border-[#29374A] px-4 flex items-center justify-between animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-[#1B293B]" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-40 bg-[#1B293B] rounded" />
                        <div className="h-2.5 w-24 bg-[#1B293B]/60 rounded" />
                      </div>
                    </div>
                    <div className="h-6 w-20 bg-[#1B293B] rounded-full" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-[#EF747B]/10 border border-[#EF747B]/30 text-[#F4F7FB] p-6 rounded-xl text-center space-y-2">
                <p className="font-semibold text-sm text-[#EF747B]">Failed to load forms</p>
                <p className="text-xs text-[#9AA9BC]">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchForms} className="mt-2 text-xs">
                  Try Again
                </Button>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#29374A] bg-[#0B1220]/70 p-8 sm:p-10 text-center space-y-5">
                <div className="h-12 w-12 bg-[#151F30] text-[#45CDBB] rounded-xl mx-auto flex items-center justify-center border border-[#45CDBB]/25">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <p className="font-display text-base font-semibold text-[#F4F7FB]">
                    {forms.length === 0 ? 'Welcome to your CloudForms workspace' : 'No forms found'}
                  </p>
                  <p className="text-xs text-[#9AA9BC]">
                    {searchQuery
                      ? 'No forms match your search query.'
                      : statusFilter !== 'all'
                      ? `You don't have any ${statusFilter} forms yet.`
                      : 'Launch your first interactive form in three simple steps.'}
                  </p>
                </div>
                {forms.length === 0 && !searchQuery && statusFilter === 'all' && (
                  <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                    <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#45CDBB]">STEP 01</span>
                      <p className="text-xs font-semibold text-[#F4F7FB] mt-0.5">Create a Form</p>
                      <p className="text-[11px] text-[#9AA9BC] mt-0.5">Choose a title and open the 3-pane Studio.</p>
                    </div>
                    <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#6D9EFF]">STEP 02</span>
                      <p className="text-xs font-semibold text-[#F4F7FB] mt-0.5">Design &amp; Publish</p>
                      <p className="text-[11px] text-[#9AA9BC] mt-0.5">Drag 11 field types and copy your share link.</p>
                    </div>
                    <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#35C98A]">STEP 03</span>
                      <p className="text-xs font-semibold text-[#F4F7FB] mt-0.5">Collect &amp; Export</p>
                      <p className="text-[11px] text-[#9AA9BC] mt-0.5">Inspect entries and export clean .xlsx files.</p>
                    </div>
                  </div>
                )}
                {canCreateForm ? (
                  <Link to="/forms/new" className="inline-block">
                    <Button className="text-xs h-9 font-semibold rounded-lg">
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Create New Form
                    </Button>
                  </Link>
                ) : (
                  <Button
                    onClick={() => navigate('/pricing')}
                    className="text-xs h-9 font-semibold rounded-lg"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    Upgrade to Create More Forms
                  </Button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden md:block">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0B1220] border-y border-[#29374A] text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC]">
                        <th className="py-2.5 pl-3 pr-3 rounded-l-lg">Form Name</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-center">Responses</th>
                        <th className="py-2.5 px-3">Last Updated</th>
                        <th className="py-2.5 pl-3 pr-3 text-right rounded-r-lg">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#29374A] text-xs">
                      {paginatedForms.map((form, idx) => {
                        const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                        const isPublished = form.status === 'published';
                        const openUpward =
                          paginatedForms.length >= 3 && idx >= paginatedForms.length - 2;

                        return (
                          <tr
                            key={form.id}
                            className="hover:bg-[#1B293B]/50 transition-colors duration-micro group"
                          >
                            <td className="py-3.5 pl-3 pr-3 max-w-[260px]">
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`h-9 w-9 rounded-lg ${tone.bg} ${tone.text} border ${tone.border} flex items-center justify-center shrink-0`}
                                >
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <Link
                                    to={`/forms/${form.id}/builder`}
                                    className="font-semibold text-[#F4F7FB] hover:text-[#45CDBB] transition-colors duration-micro truncate block"
                                    title={form.title}
                                  >
                                    {form.title}
                                  </Link>
                                  <span className="text-[11px] text-[#9AA9BC] block truncate">
                                    Created {new Date(form.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <Badge
                                variant={isPublished ? 'success' : 'secondary'}
                                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                              >
                                {isPublished ? 'Published' : 'Draft'}
                              </Badge>
                            </td>

                            <td className="py-3.5 px-3 text-center whitespace-nowrap">
                              <Link
                                to={`/forms/${form.id}/responses`}
                                className="inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-md bg-[#0B1220] hover:bg-[#45CDBB]/12 border border-[#29374A] hover:border-[#45CDBB]/30 font-mono font-semibold text-[#F4F7FB] hover:text-[#45CDBB] transition-colors duration-micro tabular-nums"
                                title="View Responses"
                              >
                                {Number(form.responseCount || 0).toLocaleString()}
                              </Link>
                            </td>

                            <td className="py-3.5 px-3 text-[#9AA9BC] font-medium whitespace-nowrap">
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </td>

                            <td className="py-3.5 pl-3 pr-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <Tooltip content="Open Studio">
                                  <Link to={`/forms/${form.id}/builder`}>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#9AA9BC] hover:text-[#45CDBB] hover:bg-[#45CDBB]/12"
                                      aria-label={`Open Studio for ${form.title}`}
                                    >
                                      <Settings2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </Link>
                                </Tooltip>

                                <Tooltip content="View Responses">
                                  <Link to={`/forms/${form.id}/responses`}>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#9AA9BC] hover:text-[#6D9EFF] hover:bg-[#6D9EFF]/12"
                                      aria-label={`View Responses for ${form.title}`}
                                    >
                                      <BarChart3 className="h-3.5 w-3.5" />
                                    </Button>
                                  </Link>
                                </Tooltip>

                                {isPublished && (
                                  <Tooltip
                                    content={
                                      copiedId === form.id ? 'Copied Link!' : 'Copy Public Link'
                                    }
                                  >
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => copyShareLink(form)}
                                      className="h-8 w-8 rounded-lg text-[#9AA9BC] hover:text-[#45CDBB] hover:bg-[#45CDBB]/12"
                                      aria-label={`Copy Public Link for ${form.title}`}
                                    >
                                      {copiedId === form.id ? (
                                        <Check className="h-3.5 w-3.5 text-[#35C98A]" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </Button>
                                  </Tooltip>
                                )}

                                <DropdownMenu>
                                  <DropdownMenuTrigger>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B]"
                                      title="More actions"
                                      aria-label={`Actions for ${form.title}`}
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="right"
                                    className={`w-48 border-[#29374A] ${openUpward ? 'bottom-full mb-2 mt-0' : ''}`}
                                  >
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/builder`)}
                                      className="text-[#F4F7FB] hover:bg-[#1B293B] hover:text-[#45CDBB]"
                                    >
                                      <Settings2 className="h-3.5 w-3.5 mr-2 text-[#45CDBB]" />
                                      Open Studio
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/preview`)}
                                      className="text-[#F4F7FB] hover:bg-[#1B293B] hover:text-[#6D9EFF]"
                                    >
                                      <Palette className="h-3.5 w-3.5 mr-2 text-[#6D9EFF]" />
                                      Preview &amp; Theme
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/edit`)}
                                      className="text-[#F4F7FB] hover:bg-[#1B293B] hover:text-[#45CDBB]"
                                    >
                                      <Edit className="h-3.5 w-3.5 mr-2 text-[#45CDBB]" />
                                      Edit Form Info
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/responses`)}
                                      className="text-[#F4F7FB] hover:bg-[#1B293B] hover:text-[#6D9EFF]"
                                    >
                                      <BarChart3 className="h-3.5 w-3.5 mr-2 text-[#6D9EFF]" />
                                      View Responses
                                    </DropdownMenuItem>
                                    {isPublished && (
                                      <DropdownMenuItem
                                        onClick={() => copyShareLink(form)}
                                        className="text-[#F4F7FB] hover:bg-[#1B293B] hover:text-[#35C98A]"
                                      >
                                        <Copy className="h-3.5 w-3.5 mr-2 text-[#35C98A]" />
                                        {copiedId === form.id ? 'Copied Link!' : 'Copy Public Link'}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => setFormToDelete(form)}
                                      className="text-[#EF747B] hover:bg-[#EF747B]/10 hover:text-[#EF747B]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 mr-2" />
                                      Delete Form
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Cards (< md) */}
                <div className="md:hidden space-y-3">
                  {paginatedForms.map((form, idx) => {
                    const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                    const isPublished = form.status === 'published';

                    return (
                      <div
                        key={form.id}
                        className="rounded-xl border border-[#29374A] bg-[#0B1220]/70 p-3.5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`h-9 w-9 rounded-lg ${tone.bg} ${tone.text} border ${tone.border} flex items-center justify-center shrink-0`}
                            >
                              <FileText className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <Link
                                to={`/forms/${form.id}/builder`}
                                className="text-sm font-semibold text-[#F4F7FB] truncate block"
                              >
                                {form.title}
                              </Link>
                              <p className="text-[11px] text-[#9AA9BC]">
                                Updated {formatRelativeTime(form.updatedAt || form.createdAt)}
                              </p>
                            </div>
                          </div>

                          <Badge
                            variant={isPublished ? 'success' : 'secondary'}
                            className="text-[10px] font-semibold shrink-0"
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </Badge>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#29374A]">
                          <Link
                            to={`/forms/${form.id}/responses`}
                            className="font-semibold text-[#45CDBB] flex items-center gap-1"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            <span>{Number(form.responseCount || 0)} Responses</span>
                          </Link>

                          <div className="flex items-center gap-1">
                            <Link to={`/forms/${form.id}/builder`}>
                              <Button variant="secondary" size="sm" className="h-8 px-2.5 text-[11px] font-semibold">
                                Studio
                              </Button>
                            </Link>
                            <Link to={`/forms/${form.id}/preview`}>
                              <Button variant="outline" size="icon" className="h-8 w-8 border-[#29374A]" title="Preview">
                                <Palette className="h-3.5 w-3.5 text-[#6D9EFF]" />
                              </Button>
                            </Link>
                            <Link to={`/forms/${form.id}/edit`}>
                              <Button variant="outline" size="icon" className="h-8 w-8 border-[#29374A]" title="Edit">
                                <Edit className="h-3.5 w-3.5 text-[#9AA9BC]" />
                              </Button>
                            </Link>
                            {isPublished && (
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => copyShareLink(form)}
                                className="h-8 w-8 border-[#29374A]"
                                title="Copy Share Link"
                              >
                                {copiedId === form.id ? (
                                  <Check className="h-3.5 w-3.5 text-[#35C98A]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5 text-[#9AA9BC]" />
                                )}
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setFormToDelete(form)}
                              className="h-8 w-8 text-[#EF747B] hover:bg-[#EF747B]/10"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Bar */}
                {totalFormPages > 1 && (
                  <div className="pt-3 border-t border-[#29374A] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9AA9BC]">
                    <span>
                      Showing{' '}
                      <strong className="text-[#F4F7FB]">
                        {(formsPage - 1) * FORMS_PER_PAGE + 1}
                      </strong>
                      –
                      <strong className="text-[#F4F7FB]">
                        {Math.min(formsPage * FORMS_PER_PAGE, filteredForms.length)}
                      </strong>{' '}
                      of <strong className="text-[#F4F7FB]">{filteredForms.length}</strong> forms
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setFormsPage((p) => Math.max(1, p - 1))}
                        disabled={formsPage <= 1}
                        className="h-8 w-8 rounded-lg border border-[#29374A] flex items-center justify-center hover:bg-[#1B293B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Previous forms page"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      {Array.from({ length: totalFormPages }, (_, idx) => idx + 1).map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => setFormsPage(pg)}
                          className={`h-8 min-w-[2rem] px-2 rounded-lg text-xs font-mono font-semibold transition-colors duration-micro cursor-pointer ${
                            pg === formsPage
                              ? 'bg-[#45CDBB] text-[#0B1220]'
                              : 'text-[#9AA9BC] hover:bg-[#1B293B] hover:text-[#F4F7FB]'
                          }`}
                        >
                          {pg}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormsPage((p) => Math.min(totalFormPages, p + 1))}
                        disabled={formsPage >= totalFormPages}
                        className="h-8 w-8 rounded-lg border border-[#29374A] flex items-center justify-center hover:bg-[#1B293B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Next forms page"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* 4. Responses & Recent Activity Section */}
          <section
            id="responses-analytics"
            aria-label="Responses and Recent Activity"
            className="xl:col-span-4 bg-[#151F30] rounded-xl border border-[#29374A] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F7FB]">
                  Recent Activity
                </h2>
                <p className="text-[11px] text-[#9AA9BC]">
                  Latest submissions and form updates.
                </p>
              </div>
              <Badge variant="brand" className="text-[11px] font-mono font-semibold px-2.5 py-0.5">
                {loading ? '—' : `${totalResponsesCount.toLocaleString()} Total`}
              </Badge>
            </div>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-1">
                    <div className="h-9 w-9 rounded-lg bg-[#1B293B] shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-4/5 bg-[#1B293B] rounded" />
                      <div className="h-2.5 w-1/2 bg-[#0B1220] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivityForms.length === 0 ? (
              <div className="rounded-xl bg-[#0B1220]/70 border border-dashed border-[#29374A] p-6 text-center space-y-2">
                <Send className="h-5 w-5 text-[#45CDBB] mx-auto" />
                <p className="text-xs font-semibold text-[#F4F7FB]">No recent workspace activity</p>
                <p className="text-[11px] text-[#9AA9BC]">
                  Create and publish a form to start tracking submissions and updates here.
                </p>
              </div>
            ) : (
              <div className="relative space-y-1 pl-0.5 before:content-[''] before:absolute before:left-[18px] before:top-4 before:bottom-4 before:w-px before:bg-[#29374A]">
                {recentActivityForms.map((f) => {
                  const hasResp = Boolean(f.lastResponseAt);
                  const isPub = f.status === 'published';
                  const iconStyle = hasResp
                    ? {
                        bg: 'bg-[#45CDBB]/12',
                        text: 'text-[#45CDBB]',
                        border: 'border-[#45CDBB]/25',
                        Icon: Inbox,
                      }
                    : isPub
                    ? {
                        bg: 'bg-[#35C98A]/12',
                        text: 'text-[#35C98A]',
                        border: 'border-[#35C98A]/25',
                        Icon: CheckCircle2,
                      }
                    : {
                        bg: 'bg-[#6D9EFF]/12',
                        text: 'text-[#6D9EFF]',
                        border: 'border-[#6D9EFF]/25',
                        Icon: Edit,
                      };
                  const IconComp = iconStyle.Icon;

                  return (
                    <Link
                      key={f.id}
                      to={hasResp ? `/forms/${f.id}/responses` : `/forms/${f.id}/builder`}
                      className="relative flex items-start gap-3 p-2 -mx-1 rounded-xl hover:bg-[#1B293B]/60 transition-colors duration-micro group"
                    >
                      <div
                        className={`relative z-10 h-9 w-9 rounded-full ${iconStyle.bg} ${iconStyle.text} border ${iconStyle.border} ring-4 ring-[#151F30] flex items-center justify-center shrink-0 mt-0.5`}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-xs font-semibold text-[#F4F7FB] group-hover:text-[#45CDBB] transition-colors duration-micro line-clamp-2 leading-snug">
                          {hasResp
                            ? `Submissions collected for ${f.title}`
                            : isPub
                            ? `${f.title} is live & published`
                            : `${f.title} saved as draft`}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-[#9AA9BC]">
                          <span>
                            {hasResp
                              ? formatRelativeTime(f.lastResponseAt)
                              : formatRelativeTime(f.updatedAt || f.createdAt)}
                          </span>
                          <span className="font-mono font-semibold text-[#45CDBB] bg-[#0B1220] border border-[#29374A] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                            {Number(f.responseCount || 0)}{' '}
                            {Number(f.responseCount || 0) === 1 ? 'resp' : 'resps'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* 5. Subscription & Pro Workspace Section (Positioned cleanly at the bottom of the Dashboard) */}
        <DashboardSubscriptionSection
          subLoading={subLoading}
          subError={subError}
          subscription={subscription}
          totalCount={totalCount}
          isPro={isPro}
          isManual={isManual}
          inGracePeriod={inGracePeriod}
          remainingGraceHours={remainingGraceHours}
          paymentStatus={paymentStatus}
          lifetimeFormsCreated={lifetimeFormsCreated}
          formLimit={formLimit}
          remainingForms={remainingForms}
          fetchSubscription={fetchSubscription}
          navigate={navigate}
          manualRenewing={manualRenewing}
          handleManualRenewal={handleManualRenewal}
          setRetryError={setRetryError}
          setRetrySuccess={setRetrySuccess}
          setRetryModalOpen={setRetryModalOpen}
          setCancelModalOpen={setCancelModalOpen}
          showHistory={showHistory}
          setShowHistory={setShowHistory}
          subHistory={subHistory}
          historyLoading={historyLoading}
          fetchSubscriptionHistory={fetchSubscriptionHistory}
          showPaymentHistory={showPaymentHistory}
          setShowPaymentHistory={setShowPaymentHistory}
          payments={payments}
          paymentsLoading={paymentsLoading}
          paymentsError={paymentsError}
          paymentStatusFilter={paymentStatusFilter}
          setPaymentStatusFilter={setPaymentStatusFilter}
          paymentPage={paymentPage}
          setPaymentPage={setPaymentPage}
          paymentPagination={paymentPagination}
          fetchPayments={fetchPayments}
          downloadingInvoiceId={downloadingInvoiceId}
          handleDownloadInvoice={handleDownloadInvoice}
        />
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(formToDelete)} onOpenChange={() => setFormToDelete(null)}>
        <DialogContent className="max-w-md rounded-xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#EF747B]/12 border border-[#EF747B]/30 text-[#EF747B] flex items-center justify-center mb-3">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#F4F7FB]">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#9AA9BC] mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-[#F4F7FB]">&quot;{formToDelete?.title}&quot;</strong>? This
              action is permanent and will remove all form fields and respondent submissions.
              {!isPro && (
                <span className="block mt-2 font-semibold text-[#EF747B]">
                  Important: Deleting a form does not restore your lifetime Free Plan creation quota.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setFormToDelete(null)}
              disabled={deleting}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade to Pro Action Dialog */}
      <Dialog open={upgradeModalOpen} onOpenChange={setUpgradeModalOpen}>
        <DialogContent className="max-w-md rounded-xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[#45CDBB] flex items-center justify-center mb-3">
              <Sparkles className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#F4F7FB]">
              Upgrade to CloudForms Pro
            </DialogTitle>
            <DialogDescription className="text-xs text-[#9AA9BC] mt-1 leading-relaxed">
              Unlock unlimited form creations, advanced response collection, and premium themes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 my-4">
            <div className="flex items-start space-x-2.5 text-xs text-[#F4F7FB]">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Form Creations</strong> — No lifetime or monthly form caps.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#F4F7FB]">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Responses</strong> — Collect and export unrestricted respondent submissions.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#F4F7FB]">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <span>
                <strong>AES-256-GCM Encryption</strong> — Protect sensitive PAN &amp; Aadhaar fields.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#F4F7FB]">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <span>
                <strong>Custom Branding &amp; Presets</strong> — Remove branding watermark and customize styles.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 my-4">
            <div className="p-3.5 bg-[#0B1220] rounded-xl border border-[#29374A] text-center">
              <p className="text-xs font-bold text-[#F4F7FB]">Pro Monthly</p>
              <p className="text-lg font-mono font-bold text-[#6D9EFF] mt-0.5">
                ₹299<span className="text-[10px] text-[#9AA9BC] font-normal">/mo</span>
              </p>
              <p className="text-[10px] text-[#9AA9BC] mt-0.5">Cancel anytime</p>
            </div>
            <div className="p-3.5 bg-[#45CDBB]/10 rounded-xl border border-[#45CDBB]/30 text-center relative overflow-hidden">
              <div className="text-[9px] font-bold uppercase bg-[#45CDBB] text-[#0B1220] py-0.5 px-2.5 rounded-full inline-block mb-0.5">
                Save 16%
              </div>
              <p className="text-xs font-bold text-[#F4F7FB]">Pro Yearly</p>
              <p className="text-lg font-mono font-bold text-[#45CDBB]">
                ₹2,999<span className="text-[10px] text-[#9AA9BC] font-normal">/yr</span>
              </p>
              <p className="text-[10px] text-[#35C98A] font-semibold">2 months free</p>
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setUpgradeModalOpen(false)}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold"
            >
              Close
            </Button>
            <Button
              variant="brand"
              onClick={() => {
                setUpgradeModalOpen(false);
                navigate('/pricing');
              }}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              View Plans &amp; Upgrade
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Pro Subscription Confirmation Dialog */}
      <Dialog
        open={cancelModalOpen}
        onOpenChange={(open) => {
          if (!cancelling) {
            setCancelModalOpen(open);
            setCancelError('');
          }
        }}
      >
        <DialogContent className="max-w-md rounded-xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#EF747B]/12 border border-[#EF747B]/30 text-[#EF747B] flex items-center justify-center mb-3">
              <AlertCircle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#F4F7FB]">
              Cancel Pro Subscription?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#9AA9BC] mt-1">
              Review the details below before confirming cancellation.
            </DialogDescription>
          </DialogHeader>

          {cancelError && (
            <div className="p-3 rounded-xl bg-[#EF747B]/10 border border-[#EF747B]/30 text-xs text-[#EF747B] flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{cancelError}</span>
            </div>
          )}

          {cancelSuccess && (
            <div className="p-3 rounded-xl bg-[#35C98A]/10 border border-[#35C98A]/30 text-xs text-[#35C98A] flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{cancelSuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-[#9AA9BC] bg-[#0B1220] p-4 rounded-xl border border-[#29374A]">
            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#F4F7FB]">Pro Access Kept Until Period End:</strong>
                <p className="text-[11px] text-[#9AA9BC] mt-0.5">
                  You keep full Pro privileges and unlimited forms until{' '}
                  <strong className="text-[#F4F7FB]">
                    {subscription?.subscription?.currentPeriodEnd
                      ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'the end of your current cycle'}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#F4F7FB]">Zero Data Loss:</strong>
                <p className="text-[11px] text-[#9AA9BC] mt-0.5">
                  All your existing forms, custom fields, and submitted responses remain completely safe and operational.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#35C98A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#F4F7FB]">No Further Billing:</strong>
                <p className="text-[11px] text-[#9AA9BC] mt-0.5">
                  Your recurring payment mandate will be stopped. You will never be charged again.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Info className="h-4 w-4 text-[#6D9EFF] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#F4F7FB]">Free Tier Reversion:</strong>
                <p className="text-[11px] text-[#9AA9BC] mt-0.5">
                  After your access period ends, your workspace transitions to the Free plan. The 5 lifetime forms quota will apply only to new form creations.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setCancelModalOpen(false)}
              disabled={cancelling}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold"
            >
              Keep My Subscription
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSubscription}
              disabled={cancelling || Boolean(cancelSuccess)}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold shadow-sm"
            >
              {cancelling ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Scheduling Cancellation...
                </>
              ) : (
                'Confirm Cancellation'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Retry Payment Modal */}
      <Dialog open={retryModalOpen} onOpenChange={setRetryModalOpen}>
        <DialogContent className="max-w-md bg-[#151F30] rounded-xl p-6 border border-[#29374A]">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[#45CDBB] flex items-center justify-center mb-3">
              <RefreshCw className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#F4F7FB]">
              Retry Subscription Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#9AA9BC] mt-1">
              Re-authorize your recurring subscription to restore full Pro access immediately.
            </DialogDescription>
          </DialogHeader>

          {retryError && (
            <div className="p-3 rounded-xl bg-[#EF747B]/10 border border-[#EF747B]/30 text-xs text-[#EF747B] flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{retryError}</span>
            </div>
          )}

          {retrySuccess && (
            <div className="p-3 rounded-xl bg-[#35C98A]/10 border border-[#35C98A]/30 text-xs text-[#35C98A] flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{retrySuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-[#9AA9BC] bg-[#0B1220] p-4 rounded-xl border border-[#29374A]">
            <div className="flex items-center justify-between pb-2 border-b border-[#29374A]">
              <span className="text-[#9AA9BC] font-medium">Subscription Plan</span>
              <span className="font-bold text-[#F4F7FB]">
                {paymentStatus?.plan?.name || subscription?.plan?.name || 'Pro Plan'}
              </span>
            </div>
            <div className="flex items-center justify-between pb-2 border-b border-[#29374A]">
              <span className="text-[#9AA9BC] font-medium">Amount Due</span>
              <span className="font-mono font-bold text-[#F4F7FB] text-sm">
                ₹
                {paymentStatus?.plan?.price
                  ? paymentStatus.plan.price / 100
                  : subscription?.plan?.price
                  ? subscription.plan.price / 100
                  : 299}
              </span>
            </div>
            {paymentStatus?.latestFailure?.failureReason && (
              <div className="p-2.5 rounded-lg bg-[#E9B45B]/10 border border-[#E9B45B]/30 text-[11px] text-[#E9B45B]">
                <strong>Previous Failure:</strong> {paymentStatus.latestFailure.failureReason}
              </div>
            )}
            <div className="text-[11px] text-[#9AA9BC] space-y-1.5 pt-1">
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#35C98A] mr-1.5 shrink-0" />
                Supports UPI AutoPay mandates and Credit/Debit Cards
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#35C98A] mr-1.5 shrink-0" />
                Instantly restores unlimited form creation &amp; Pro features
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#35C98A] mr-1.5 shrink-0" />
                Securely authorized via Razorpay Test Mode checkout
              </p>
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setRetryModalOpen(false)}
              disabled={retrying}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold"
            >
              Cancel
            </Button>
            <Button
              variant="brand"
              onClick={handleRetryPayment}
              disabled={retrying || Boolean(retrySuccess)}
              className="w-full sm:w-auto text-xs h-10 rounded-xl font-semibold shadow-sm"
            >
              {retrying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Opening Checkout...
                </>
              ) : (
                'Proceed to Pay / Reauthorize'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ProWelcomeOverlay
        open={proWelcome.open}
        firstName={user?.name ? user.name.trim().split(/\s+/)[0] : ''}
        planName={proWelcome.planName}
        billingMethod={proWelcome.billingMethod}
        validUntil={proWelcome.validUntil}
        onClose={() => setProWelcome((prev) => ({ ...prev, open: false }))}
        onExplore={() => {
          setProWelcome((prev) => ({ ...prev, open: false }));
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />
    </WorkspaceShell>
  );
};

export default Dashboard;
