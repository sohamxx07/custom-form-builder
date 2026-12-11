import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  { bg: 'bg-[#EEF2FF]', text: 'text-[#4F46E5]', border: 'border-[#C7D2FE]' },
  { bg: 'bg-[#ECFDF5]', text: 'text-[#10B981]', border: 'border-[#A7F3D0]' },
  { bg: 'bg-[#F1F5F9]', text: 'text-[#475569]', border: 'border-[#E2E8F0]' },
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
  const myFormsSectionRef = useRef(null);
  const hasAutoScrolledForSearchRef = useRef(false);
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
          color: '#4F46E5',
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
        theme: { color: '#4F46E5' },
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

  // Bring My Forms into view once when a search is initiated (without fighting typing or clearing)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      hasAutoScrolledForSearchRef.current = false;
      return;
    }

    if (hasAutoScrolledForSearchRef.current) return;
    hasAutoScrolledForSearchRef.current = true;

    const target = myFormsSectionRef.current;
    if (!target) return;

    const frameId = window.requestAnimationFrame(() => {
      const rect = target.getBoundingClientRect();
      const topbarHeight = 64;
      const alreadyVisible = rect.top >= topbarHeight && rect.top <= window.innerHeight * 0.65;
      if (alreadyVisible) return;

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [searchQuery]);

  useEffect(() => {
    if (formsPage > totalFormPages) {
      setFormsPage(totalFormPages);
    }
  }, [formsPage, totalFormPages]);

  const recentLimit = searchQuery.trim() ? 8 : 5;
  const displayedRecentForms = useMemo(
    () => filteredForms.slice(0, recentLimit),
    [filteredForms, recentLimit]
  );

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
            ? 'bg-[#4F46E5]/25 text-white font-semibold border border-[#4F46E5]/45'
            : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5 text-indigo-300" />
          All Forms
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 border border-white/10 tabular-nums">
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
            ? 'bg-[#10B981]/20 text-emerald-200 font-semibold border border-[#10B981]/35'
            : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
          Published
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 border border-white/10 tabular-nums">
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
            ? 'bg-[#F59E0B]/20 text-amber-200 font-semibold border border-[#F59E0B]/35'
            : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
          Drafts
        </span>
        <span className="text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 border border-white/10 tabular-nums">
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
          className="cf-enter cf-shadow-soft cf-card-glow relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-white via-white to-[#EEF2FF]/75 px-6 py-6 sm:px-7 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-12 h-52 w-52 rounded-full blur-3xl opacity-30"
            style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.32) 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full blur-3xl opacity-20"
            style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, transparent 70%)' }}
          />

          <div className="relative space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap text-xs text-[#64748B]">
              <span className="font-medium">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </span>
              <span aria-hidden="true" className="text-[#CBD5E1]">•</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                  isPro
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                    : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPro ? 'bg-[#10B981]' : 'bg-[#4F46E5]'
                  }`}
                />
                {isPro ? 'Pro Workspace' : 'Free Plan'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[#0F172A] leading-tight">
              Welcome back, {firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Overview of your forms, live respondent submissions, and workspace capacity.
            </p>
          </div>

          <div className="relative flex items-center flex-wrap gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => scrollToSection('analytics', 'analytics-strip')}
              className="group h-9 px-3.5 text-xs font-semibold"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#4F46E5] transition-transform duration-200 group-hover:scale-110" />
              <span>View Analytics</span>
            </Button>

            <Link to="/pricing">
              <Button variant="outline" className="group h-9 px-3.5 text-xs font-semibold">
                <CreditCard className="h-3.5 w-3.5 text-[#0EA5E9] transition-transform duration-200 group-hover:scale-110" />
                <span>Plans &amp; Billing</span>
              </Button>
            </Link>

            {canCreateForm ? (
              <Link to="/forms/new">
                <Button className="group h-9 px-4 text-xs font-semibold">
                  <Plus className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
                  <span>Create New Form</span>
                  <ArrowRight className="h-3.5 w-3.5 cf-icon-shift" />
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => navigate('/pricing')}
                className="group h-9 px-4 text-xs font-semibold"
              >
                <Sparkles className="h-4 w-4" />
                <span>Upgrade to Pro</span>
                <ArrowRight className="h-3.5 w-3.5 cf-icon-shift" />
              </Button>
            )}
          </div>
        </section>

        {/* Form Statistics Cards */}
        <section aria-label="Workspace key statistics" className="cf-enter-delay-1">
          {error && (
            <div className="mb-4 bg-[#FEF2F2] border border-[#FECACA] text-[#0F172A] px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <span>{error}</span>
              </div>
              <Button size="sm" variant="outline" onClick={fetchForms} className="h-8 text-xs self-start sm:self-auto">
                Retry
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* KPI 1: Total Forms */}
            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                  <span className="h-8 w-8 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span>Total Forms</span>
                </div>
                {!loading && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-2 py-0.5 text-[10px] font-semibold text-[#4F46E5] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                    {publishedCount} live
                  </span>
                )}
              </div>
              <div>
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#0F172A] tracking-tight tabular-nums">
                  {loading ? '—' : totalCount}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-1.5">
                  {loading ? 'Loading workspace...' : `${publishedCount} published · ${draftCount} draft`}
                </p>
              </div>
            </div>

            {/* KPI 2: Total Responses */}
            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8]" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                  <span className="h-8 w-8 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <Inbox className="h-4 w-4" />
                  </span>
                  <span>Total Responses</span>
                </div>
                {!loading && totalResponsesCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2 py-0.5 text-[10px] font-semibold text-[#0284C7] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0EA5E9]" />
                    {respondedFormsCount} active
                  </span>
                )}
              </div>
              <div>
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#0F172A] tracking-tight tabular-nums">
                  {loading ? '—' : totalResponsesCount.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-1.5">
                  {loading
                    ? 'Syncing counts...'
                    : respondedFormsCount > 0
                    ? `Across ${respondedFormsCount} ${respondedFormsCount === 1 ? 'form' : 'forms'}`
                    : 'No submissions yet'}
                </p>
              </div>
            </div>

            {/* KPI 3: Published Forms */}
            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#10B981] to-[#34D399]" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                  <span className="h-8 w-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#10B981] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>Published Forms</span>
                </div>
                {!loading && totalCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#047857] tabular-nums">
                    {publishRatePct}% live
                  </span>
                )}
              </div>
              <div>
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#0F172A] tracking-tight tabular-nums">
                  {loading ? '—' : publishedCount}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-1.5">
                  {loading ? 'Checking status...' : totalCount > 0 ? 'Publicly collecting entries' : 'Ready to publish'}
                </p>
              </div>
            </div>

            {/* KPI 4: Drafts & Plan Capacity */}
            <div className="cf-card-interactive cf-shadow-soft relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 group">
              <span aria-hidden="true" className="cf-metric-accent absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                  <span className="h-8 w-8 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <Layers className="h-4 w-4" />
                  </span>
                  <span>Draft Forms</span>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#475569]">
                  {isPro ? 'Unlimited' : `${remainingForms}/${formLimit} left`}
                </span>
              </div>
              <div>
                <p className="font-display text-3xl sm:text-[34px] leading-none font-bold text-[#0F172A] tracking-tight tabular-nums">
                  {loading ? '—' : draftCount}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-1.5">
                  {subLoading
                    ? 'Checking quota...'
                    : isPro
                    ? 'Unlimited Pro quota'
                    : `${remainingForms} of ${formLimit} free slots left`}
                </p>
              </div>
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
        <div className="cf-enter-delay-2 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Forms Management Section */}
          <section
            id="my-forms"
            ref={myFormsSectionRef}
            aria-label="My Forms Table"
            className="xl:col-span-8 scroll-mt-20 cf-shadow-soft bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    {searchQuery.trim() ? 'Matching Forms' : 'Recent Forms'}{' '}
                    <span className="text-xs font-mono font-semibold text-[#64748B] ml-1">
                      ({filteredForms.length})
                    </span>
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    {searchQuery.trim()
                      ? 'Filtered results from your workspace. Open My Forms for full directory controls.'
                      : 'Your latest forms at a glance. Jump into Studio or view all forms.'}
                  </p>
                </div>

                <Link
                  to={searchQuery.trim() ? `/forms?q=${encodeURIComponent(searchQuery.trim())}` : '/forms'}
                  className="shrink-0"
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="group h-8 px-3 text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    <span>View All Forms</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 cf-icon-shift text-[#4F46E5]" />
                  </Button>
                </Link>
              </div>

              {/* Status Tabs */}
              <div className="flex items-center">
                <div className="inline-flex items-center flex-wrap bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-white text-[#4F46E5] font-semibold border border-[#E2E8F0] shadow-2xs'
                        : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    All ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('published')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                      statusFilter === 'published'
                        ? 'bg-[#ECFDF5] text-[#047857] font-semibold border border-[#A7F3D0] shadow-2xs'
                        : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    Published ({publishedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('draft')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                      statusFilter === 'draft'
                        ? 'bg-[#FFFBEB] text-[#B45309] font-semibold border border-[#FDE68A] shadow-2xs'
                        : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    Drafts ({draftCount})
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 flex items-center justify-between animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-[#E2E8F0]" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-40 bg-[#E2E8F0] rounded" />
                        <div className="h-2.5 w-24 bg-[#E2E8F0]/70 rounded" />
                      </div>
                    </div>
                    <div className="h-6 w-20 bg-[#E2E8F0] rounded-full" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#0F172A] p-6 rounded-xl text-center space-y-2">
                <p className="font-semibold text-sm text-[#EF4444]">Failed to load forms</p>
                <p className="text-xs text-[#64748B]">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchForms} className="mt-2 text-xs">
                  Try Again
                </Button>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-8 sm:p-10 text-center space-y-5">
                <div className="h-12 w-12 bg-[#EEF2FF] text-[#4F46E5] rounded-xl mx-auto flex items-center justify-center border border-[#C7D2FE]">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <p className="font-display text-base font-semibold text-[#0F172A]">
                    {forms.length === 0 ? 'Welcome to your CloudForms workspace' : 'No forms found'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {searchQuery
                      ? 'No forms match your search query.'
                      : statusFilter !== 'all'
                      ? `You don't have any ${statusFilter} forms yet.`
                      : 'Launch your first interactive form in three simple steps.'}
                  </p>
                </div>
                {forms.length === 0 && !searchQuery && statusFilter === 'all' && (
                  <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                    <div className="cf-card-interactive rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#4F46E5]">STEP 01</span>
                      <p className="text-xs font-semibold text-[#0F172A] mt-0.5">Create a Form</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Choose a title and open the 3-pane Studio.</p>
                    </div>
                    <div className="cf-card-interactive rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#0EA5E9]">STEP 02</span>
                      <p className="text-xs font-semibold text-[#0F172A] mt-0.5">Design &amp; Publish</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Drag 11 field types and copy your share link.</p>
                    </div>
                    <div className="cf-card-interactive rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                      <span className="text-[10px] font-mono font-bold text-[#10B981]">STEP 03</span>
                      <p className="text-xs font-semibold text-[#0F172A] mt-0.5">Collect &amp; Export</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Inspect entries and export clean .xlsx files.</p>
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
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="py-2.5 pl-3 pr-2 rounded-l-lg">Form Name</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Status</th>
                        <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Responses</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Last Updated</th>
                        <th className="py-2.5 pl-2 pr-3 text-right rounded-r-lg whitespace-nowrap w-[88px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-xs">
                      {displayedRecentForms.map((form, idx) => {
                        const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                        const isPublished = form.status === 'published';
                        const openUpward =
                          displayedRecentForms.length >= 3 && idx >= displayedRecentForms.length - 2;

                        return (
                          <tr
                            key={form.id}
                            className="hover:bg-[#F8FAFC] transition-colors duration-150 group"
                          >
                            <td className="py-3.5 pl-3 pr-2 max-w-[180px] xl:max-w-[220px]">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`h-9 w-9 rounded-lg ${tone.bg} ${tone.text} border ${tone.border} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                                >
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <Link
                                    to={`/forms/${form.id}/builder`}
                                    className="font-semibold text-[#0F172A] hover:text-[#4F46E5] transition-colors duration-150 truncate block"
                                    title={form.title}
                                  >
                                    {form.title}
                                  </Link>
                                  <span className="text-[11px] text-[#64748B] block truncate">
                                    Created {new Date(form.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-2.5 whitespace-nowrap">
                              <Badge
                                variant={isPublished ? 'success' : 'secondary'}
                                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                              >
                                {isPublished ? 'Published' : 'Draft'}
                              </Badge>
                            </td>

                            <td className="py-3.5 px-2.5 text-center whitespace-nowrap">
                              <Link
                                to={`/forms/${form.id}/responses`}
                                className="inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-md bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#E2E8F0] hover:border-[#C7D2FE] font-mono font-semibold text-[#0F172A] hover:text-[#4F46E5] transition-colors duration-150 tabular-nums"
                                title="View Responses"
                              >
                                {Number(form.responseCount || 0).toLocaleString()}
                              </Link>
                            </td>

                            <td className="py-3.5 px-2.5 text-[#64748B] font-medium whitespace-nowrap text-[11px]">
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </td>

                            <td className="py-3.5 pl-2 pr-3 text-right whitespace-nowrap w-[88px]">
                              <div className="inline-flex items-center justify-end gap-1 opacity-90 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
                                <Tooltip content="Open Studio">
                                  <Link to={`/forms/${form.id}/builder`}>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#64748B] hover:text-[#4F46E5] hover:bg-[#EEF2FF]"
                                      aria-label={`Open Studio for ${form.title}`}
                                    >
                                      <Settings2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </Link>
                                </Tooltip>

                                <DropdownMenu>
                                  <DropdownMenuTrigger>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                                      title="More actions"
                                      aria-label={`Actions for ${form.title}`}
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="right"
                                    className={`w-48 border-[#E2E8F0] ${openUpward ? 'bottom-full mb-2 mt-0' : ''}`}
                                  >
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/builder`)}
                                    >
                                      <Settings2 className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                                      Open Studio
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/preview`)}
                                    >
                                      <Palette className="h-3.5 w-3.5 mr-2 text-[#0EA5E9]" />
                                      Preview &amp; Theme
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/edit`)}
                                    >
                                      <Edit className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                                      Edit Form Info
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/responses`)}
                                    >
                                      <BarChart3 className="h-3.5 w-3.5 mr-2 text-[#10B981]" />
                                      View Responses
                                    </DropdownMenuItem>
                                    {isPublished && (
                                      <DropdownMenuItem
                                        onClick={() => copyShareLink(form)}
                                      >
                                        <Copy className="h-3.5 w-3.5 mr-2 text-[#10B981]" />
                                        {copiedId === form.id ? 'Copied Link!' : 'Copy Public Link'}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => setFormToDelete(form)}
                                      className="text-[#EF4444] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:bg-[#FEF2F2] focus-visible:text-[#DC2626]"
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
                  {displayedRecentForms.map((form, idx) => {
                    const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                    const isPublished = form.status === 'published';

                    return (
                      <div
                        key={form.id}
                        className="cf-card-interactive rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3.5 space-y-3"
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
                                className="text-sm font-semibold text-[#0F172A] truncate block"
                              >
                                {form.title}
                              </Link>
                              <p className="text-[11px] text-[#64748B]">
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

                        <div className="flex items-center justify-between gap-2 text-xs pt-2.5 border-t border-[#E2E8F0]">
                          <Link
                            to={`/forms/${form.id}/responses`}
                            className="inline-flex items-center gap-1.5 font-semibold text-[#4F46E5] py-1 min-w-0"
                          >
                            <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{Number(form.responseCount || 0)} Responses</span>
                          </Link>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Link to={`/forms/${form.id}/builder`}>
                              <Button variant="secondary" size="sm" className="h-9 px-3 text-xs font-semibold rounded-lg">
                                <Settings2 className="h-3.5 w-3.5 mr-1.5" />
                                Open Studio
                              </Button>
                            </Link>

                            <DropdownMenu>
                              <DropdownMenuTrigger>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-9 w-9 rounded-lg border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
                                  aria-label={`More actions for ${form.title}`}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="right" className="w-48 border-[#E2E8F0]">
                                <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/preview`)}>
                                  <Palette className="h-3.5 w-3.5 mr-2 text-[#0EA5E9]" />
                                  Preview &amp; Theme
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/edit`)}>
                                  <Edit className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                                  Edit Form Info
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigate(`/forms/${form.id}/responses`)}>
                                  <BarChart3 className="h-3.5 w-3.5 mr-2 text-[#10B981]" />
                                  View Responses
                                </DropdownMenuItem>
                                {isPublished && (
                                  <DropdownMenuItem onClick={() => copyShareLink(form)}>
                                    <Copy className="h-3.5 w-3.5 mr-2 text-[#10B981]" />
                                    {copiedId === form.id ? 'Copied Link!' : 'Copy Public Link'}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setFormToDelete(form)}
                                  className="text-[#EF4444] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:bg-[#FEF2F2] focus-visible:text-[#DC2626]"
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-2" />
                                  Delete Form
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* View All Footer Bar */}
                {filteredForms.length > 0 && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
                    <span>
                      Showing{' '}
                      <strong className="text-[#0F172A]">
                        {displayedRecentForms.length}
                      </strong>{' '}
                      of <strong className="text-[#0F172A]">{filteredForms.length}</strong>{' '}
                      {filteredForms.length === 1 ? 'form' : 'forms'}
                    </span>

                    <Link
                      to={searchQuery.trim() ? `/forms?q=${encodeURIComponent(searchQuery.trim())}` : '/forms'}
                      className="group inline-flex items-center gap-1.5 font-semibold text-[#4F46E5] hover:text-[#4338CA] transition-colors duration-150"
                    >
                      <span>
                        {filteredForms.length > displayedRecentForms.length
                          ? `View all ${filteredForms.length} forms in My Forms`
                          : 'Manage all forms in My Forms'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 cf-icon-shift" />
                    </Link>
                  </div>
                )}
              </>
            )}
          </section>

          {/* 4. Responses & Recent Activity Section */}
          <section
            id="responses-analytics"
            aria-label="Responses and Recent Activity"
            className="xl:col-span-4 cf-shadow-soft bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Recent Activity
                </h2>
                <p className="text-[11px] text-[#64748B]">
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
                    <div className="h-9 w-9 rounded-lg bg-[#E2E8F0] shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-4/5 bg-[#E2E8F0] rounded" />
                      <div className="h-2.5 w-1/2 bg-[#F1F5F9] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivityForms.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] p-6 text-center space-y-2">
                <Send className="h-5 w-5 text-[#4F46E5] mx-auto" />
                <p className="text-xs font-semibold text-[#0F172A]">No recent workspace activity</p>
                <p className="text-[11px] text-[#64748B]">
                  Create and publish a form to start tracking submissions and updates here.
                </p>
              </div>
            ) : (
              <div className="relative space-y-1 pl-0.5 before:content-[''] before:absolute before:left-[18px] before:top-4 before:bottom-4 before:w-px before:bg-[#E2E8F0]">
                {recentActivityForms.map((f) => {
                  const hasResp = Boolean(f.lastResponseAt);
                  const isPub = f.status === 'published';
                  const iconStyle = hasResp
                    ? {
                        bg: 'bg-[#EEF2FF]',
                        text: 'text-[#4F46E5]',
                        border: 'border-[#C7D2FE]',
                        Icon: Inbox,
                      }
                    : isPub
                    ? {
                        bg: 'bg-[#ECFDF5]',
                        text: 'text-[#10B981]',
                        border: 'border-[#A7F3D0]',
                        Icon: CheckCircle2,
                      }
                    : {
                        bg: 'bg-[#F0F9FF]',
                        text: 'text-[#0284C7]',
                        border: 'border-[#BAE6FD]',
                        Icon: Edit,
                      };
                  const IconComp = iconStyle.Icon;

                  return (
                    <Link
                      key={f.id}
                      to={hasResp ? `/forms/${f.id}/responses` : `/forms/${f.id}/builder`}
                      className="relative flex items-start gap-3 p-2 -mx-1 rounded-xl hover:bg-[#F8FAFC] transition-colors duration-150 group"
                    >
                      <div
                        className={`relative z-10 h-9 w-9 rounded-full ${iconStyle.bg} ${iconStyle.text} border ${iconStyle.border} ring-4 ring-white flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105`}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-xs font-semibold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors duration-150 line-clamp-2 leading-snug">
                          {hasResp
                            ? `Submissions collected for ${f.title}`
                            : isPub
                            ? `${f.title} is live & published`
                            : `${f.title} saved as draft`}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-[#64748B]">
                          <span>
                            {hasResp
                              ? formatRelativeTime(f.lastResponseAt)
                              : formatRelativeTime(f.updatedAt || f.createdAt)}
                          </span>
                          <span className="font-mono font-semibold text-[#4F46E5] bg-[#EEF2FF] border border-[#C7D2FE] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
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
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#EF4444] flex items-center justify-center mb-3">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#0F172A]">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-[#0F172A]">&quot;{formToDelete?.title}&quot;</strong>? This
              action is permanent and will remove all form fields and respondent submissions.
              {!isPro && (
                <span className="block mt-2 font-semibold text-[#EF4444]">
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
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center mb-3">
              <Sparkles className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#0F172A]">
              Upgrade to CloudForms Pro
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Unlock unlimited form creations, advanced response collection, and premium themes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 my-4">
            <div className="flex items-start space-x-2.5 text-xs text-[#0F172A]">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Form Creations</strong> — No lifetime or monthly form caps.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#0F172A]">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Responses</strong> — Collect and export unrestricted respondent submissions.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#0F172A]">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                <strong>AES-256-GCM Encryption</strong> — Protect sensitive PAN &amp; Aadhaar fields.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-[#0F172A]">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                <strong>Custom Branding &amp; Presets</strong> — Remove branding watermark and customize styles.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 my-4">
            <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
              <p className="text-xs font-bold text-[#0F172A]">Pro Monthly</p>
              <p className="text-lg font-mono font-bold text-[#0F172A] mt-0.5">
                ₹299<span className="text-[10px] text-[#64748B] font-normal">/mo</span>
              </p>
              <p className="text-[10px] text-[#64748B] mt-0.5">Cancel anytime</p>
            </div>
            <div className="p-3.5 bg-[#EEF2FF]/70 rounded-xl border border-[#C7D2FE] text-center relative overflow-hidden">
              <div className="text-[9px] font-bold uppercase bg-[#4F46E5] text-white py-0.5 px-2.5 rounded-full inline-block mb-0.5">
                Save 16%
              </div>
              <p className="text-xs font-bold text-[#0F172A]">Pro Yearly</p>
              <p className="text-lg font-mono font-bold text-[#4F46E5]">
                ₹2,999<span className="text-[10px] text-[#64748B] font-normal">/yr</span>
              </p>
              <p className="text-[10px] text-[#10B981] font-semibold">2 months free</p>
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
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#EF4444] flex items-center justify-center mb-3">
              <AlertCircle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#0F172A]">
              Cancel Pro Subscription?
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B] mt-1">
              Review the details below before confirming cancellation.
            </DialogDescription>
          </DialogHeader>

          {cancelError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#EF4444] flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{cancelError}</span>
            </div>
          )}

          {cancelSuccess && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857] flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{cancelSuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-[#64748B] bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#0F172A]">Pro Access Kept Until Period End:</strong>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  You keep full Pro privileges and unlimited forms until{' '}
                  <strong className="text-[#0F172A]">
                    {subscription?.subscription?.currentPeriodEnd
                      ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'the end of your current cycle'}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#0F172A]">Zero Data Loss:</strong>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  All your existing forms, custom fields, and submitted responses remain completely safe and operational.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#0F172A]">No Further Billing:</strong>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Your recurring payment mandate will be stopped. You will never be charged again.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Info className="h-4 w-4 text-[#0EA5E9] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#0F172A]">Free Tier Reversion:</strong>
                <p className="text-[11px] text-[#64748B] mt-0.5">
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
        <DialogContent className="max-w-md bg-white rounded-2xl p-6 border border-[#E2E8F0]">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center mb-3">
              <RefreshCw className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#0F172A]">
              Retry Subscription Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B] mt-1">
              Re-authorize your recurring subscription to restore full Pro access immediately.
            </DialogDescription>
          </DialogHeader>

          {retryError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#EF4444] flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{retryError}</span>
            </div>
          )}

          {retrySuccess && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857] flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{retrySuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-[#64748B] bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
              <span className="text-[#64748B] font-medium">Subscription Plan</span>
              <span className="font-bold text-[#0F172A]">
                {paymentStatus?.plan?.name || subscription?.plan?.name || 'Pro Plan'}
              </span>
            </div>
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
              <span className="text-[#64748B] font-medium">Amount Due</span>
              <span className="font-mono font-bold text-[#0F172A] text-sm">
                ₹
                {paymentStatus?.plan?.price
                  ? paymentStatus.plan.price / 100
                  : subscription?.plan?.price
                  ? subscription.plan.price / 100
                  : 299}
              </span>
            </div>
            {paymentStatus?.latestFailure?.failureReason && (
              <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#B45309]">
                <strong>Previous Failure:</strong> {paymentStatus.latestFailure.failureReason}
              </div>
            )}
            <div className="text-[11px] text-[#64748B] space-y-1.5 pt-1">
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#10B981] mr-1.5 shrink-0" />
                Supports UPI AutoPay mandates and Credit/Debit Cards
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#10B981] mr-1.5 shrink-0" />
                Instantly restores unlimited form creation &amp; Pro features
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#10B981] mr-1.5 shrink-0" />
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
