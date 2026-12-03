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
  { bg: 'bg-[#EEEAFE]', text: 'text-[#635BDB]', border: 'border-[#DDD5FA]' },
  { bg: 'bg-[#E7F8FA]', text: 'text-[#117A84]', border: 'border-[#B9ECEF]' },
  { bg: 'bg-slate-100', text: 'text-[#14213D]', border: 'border-[#E3E7F0]' },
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
      setSubscription(response.data.data || null);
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
            await subscriptionService.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });
            setRetrySuccess('Payment verified successfully! Your Pro subscription has been restored.');
            await fetchSubscription();
            await fetchPaymentStatus();
            fetchPayments(1, paymentStatusFilter);
            setTimeout(() => {
              setRetryModalOpen(false);
              setRetrySuccess('');
            }, 1500);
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
            await subscriptionService.verifyManualPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planCode,
            });
            await fetchSubscription();
            await fetchPayments(1, paymentStatusFilter);
            toast.success('Pro workspace renewed successfully!');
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
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-white/15 text-white font-semibold border border-white/15 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5 text-[#20B8C5]" />
          All Forms
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
          {totalCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setStatusFilter('published');
          scrollToSection('forms', 'my-forms');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-400/30 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Published
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
          {publishedCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setStatusFilter('draft');
          scrollToSection('forms', 'my-forms');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-[#20B8C5]/20 text-[#20B8C5] font-semibold border border-[#20B8C5]/30 shadow-xs'
            : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-amber-400" />
          Drafts
        </span>
        <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded bg-white/10 text-slate-200 tabular-nums">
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
          className="relative overflow-hidden rounded-2xl bg-[#14213D] border border-white/10 px-6 py-6 sm:px-8 sm:py-7 text-white shadow-sm"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #635BDB 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full blur-3xl opacity-25"
            style={{ background: 'radial-gradient(circle, #20B8C5 0%, transparent 70%)' }}
          />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPro ? 'bg-emerald-400' : 'bg-[#20B8C5]'
                  }`}
                />
                <span>{isPro ? 'Pro Workspace' : 'Free Plan'}</span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-tight">
                  Welcome back, {firstName}!
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  Here&apos;s an overview of your forms, live respondent submissions, and workspace capacity.
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2.5 pt-1">
                {canCreateForm ? (
                  <Link to="/forms/new">
                    <Button className="h-10 px-4 text-xs font-semibold">
                      <Plus className="h-4 w-4" />
                      <span>Create New Form</span>
                    </Button>
                  </Link>
                ) : (
                  <Button
                    onClick={() => navigate('/pricing')}
                    className="h-10 px-4 text-xs font-semibold"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Upgrade to Pro</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => scrollToSection('analytics', 'analytics-strip')}
                  className="h-10 px-4 text-xs font-semibold"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>View Analytics</span>
                </Button>

                <Link to="/pricing">
                  <button
                    type="button"
                    className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.985] text-white border border-white/15 font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-[#20B8C5]" />
                    <span>Plans &amp; Billing</span>
                  </button>
                </Link>
              </div>
            </div>

            {/* Clean Lightweight Workspace Summary Card */}
            <div className="hidden md:flex items-center justify-end shrink-0" aria-hidden="true">
              <div className="w-64 rounded-xl bg-white/[0.08] backdrop-blur-sm border border-white/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-white">Workspace Summary</span>
                  <span className="text-[10px] font-semibold text-[#20B8C5] bg-[#20B8C5]/15 border border-[#20B8C5]/30 px-2 py-0.5 rounded-full">
                    {publishedCount} Live
                  </span>
                </div>

                <div className="bg-white/10 rounded-lg border border-white/10 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded bg-[#635BDB]/30 text-white flex items-center justify-center">
                        <FileText className="h-2.5 w-2.5" />
                      </span>
                      Forms created
                    </span>
                    <span className="font-bold text-white">{loading ? '—' : totalCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded bg-[#20B8C5]/25 text-[#20B8C5] flex items-center justify-center">
                        <Inbox className="h-2.5 w-2.5" />
                      </span>
                      Submissions
                    </span>
                    <span className="font-bold text-white">{loading ? '—' : totalResponsesCount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded bg-emerald-400/20 text-emerald-300 flex items-center justify-center">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      </span>
                      Publish rate
                    </span>
                    <span className="font-bold text-white">{loading ? '—' : `${publishRatePct}%`}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Form Statistics Cards */}
        <section aria-label="Workspace key statistics">
          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <Button size="sm" variant="outline" onClick={fetchForms} className="h-8 text-xs self-start sm:self-auto">
                Retry
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            {/* KPI 1: Total Forms */}
            <Card className="border-[#E3E7F0] border-l-4 border-l-[#635BDB] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-[#DDD5FA] transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#635BDB]" />
                    <p className="text-xs font-semibold text-[#68738A]">Total Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[28px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : totalCount}
                  </p>
                  <p className="text-[11px] font-medium text-[#68738A] mt-1 truncate">
                    {loading
                      ? 'Loading workspace...'
                      : `${publishedCount} published · ${draftCount} draft`}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] flex items-center justify-center border border-[#DDD5FA] shrink-0 shadow-2xs">
                  <FileText className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* KPI 2: Total Responses */}
            <Card className="border-[#E3E7F0] border-l-4 border-l-[#20B8C5] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-[#B9ECEF] transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#20B8C5]" />
                    <p className="text-xs font-semibold text-[#68738A]">Total Responses</p>
                  </div>
                  <p className="text-2xl sm:text-[28px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : totalResponsesCount.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-semibold text-[#117A84] mt-1 truncate">
                    {loading
                      ? 'Syncing counts...'
                      : respondedFormsCount > 0
                      ? `Across ${respondedFormsCount} ${respondedFormsCount === 1 ? 'form' : 'forms'}`
                      : 'No submissions yet'}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#E7F8FA] to-[#D1F2F5] text-[#117A84] flex items-center justify-center border border-[#B9ECEF] shrink-0 shadow-2xs">
                  <Inbox className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* KPI 3: Published Forms */}
            <Card className="border-[#E3E7F0] border-l-4 border-l-emerald-500 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-emerald-200 transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <p className="text-xs font-semibold text-[#68738A]">Published Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[28px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : publishedCount}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-600 mt-1 truncate">
                    {loading
                      ? 'Checking status...'
                      : totalCount > 0
                      ? `${publishRatePct}% of forms live`
                      : 'Ready to publish'}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shrink-0 shadow-2xs">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* KPI 4: Drafts & Plan Capacity */}
            <Card className="border-[#E3E7F0] border-l-4 border-l-amber-500 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-amber-200 transition-all duration-200 bg-white rounded-xl">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <p className="text-xs font-semibold text-[#68738A]">Draft Forms</p>
                  </div>
                  <p className="text-2xl sm:text-[28px] font-bold text-[#172033] tracking-tight mt-1 tabular-nums">
                    {loading ? '—' : draftCount}
                  </p>
                  <p className="text-[11px] font-medium text-[#68738A] mt-1 truncate">
                    {subLoading
                      ? 'Checking quota...'
                      : isPro
                      ? 'Unlimited Pro quota'
                      : `${remainingForms} of ${formLimit} free slots left`}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 shrink-0 shadow-2xs">
                  <Layers className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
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
            className="xl:col-span-8 bg-white rounded-xl border border-[#E3E7F0] shadow-card p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#172033]">
                  My Forms{' '}
                  <span className="text-xs font-semibold text-[#68738A] ml-1">
                    ({filteredForms.length})
                  </span>
                </h2>
                <p className="text-[11px] text-[#68738A]">
                  Edit fields, preview themes, publish links, and inspect responses.
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2">
                {/* Status Tabs */}
                <div className="flex items-center bg-[#F5F6FA] border border-[#E3E7F0] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-[#635BDB] text-white shadow-sm'
                        : 'text-[#68738A] hover:text-[#172033]'
                    }`}
                  >
                    All ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('published')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      statusFilter === 'published'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-[#68738A] hover:text-[#172033]'
                    }`}
                  >
                    Published ({publishedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('draft')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      statusFilter === 'draft'
                        ? 'bg-[#14213D] text-white shadow-sm'
                        : 'text-[#68738A] hover:text-[#172033]'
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
                    className="h-16 rounded-lg bg-slate-50 border border-slate-100 px-4 flex items-center justify-between animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-slate-200" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-40 bg-slate-200 rounded" />
                        <div className="h-2.5 w-24 bg-slate-100 rounded" />
                      </div>
                    </div>
                    <div className="h-6 w-20 bg-slate-200 rounded-full" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-xl text-center space-y-2">
                <p className="font-bold text-sm">Failed to load forms</p>
                <p className="text-xs">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchForms} className="mt-2 text-xs">
                  Try Again
                </Button>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E3E7F0] bg-[#F5F6FA] p-10 text-center space-y-3">
                <div className="h-12 w-12 bg-white text-[#635BDB] rounded-xl mx-auto flex items-center justify-center border border-[#DDD5FA] shadow-xs">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div className="max-w-xs mx-auto space-y-1">
                  <p className="text-sm font-bold text-[#172033]">No forms found</p>
                  <p className="text-xs text-[#68738A]">
                    {searchQuery
                      ? 'No forms match your search query.'
                      : statusFilter !== 'all'
                      ? `You don't have any ${statusFilter} forms yet.`
                      : 'Get started by creating your very first custom interactive form.'}
                  </p>
                </div>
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
                      <tr className="bg-[#F5F6FA] border-y border-[#E3E7F0] text-[11px] font-semibold uppercase tracking-wider text-[#68738A]">
                        <th className="py-2.5 pl-3 pr-3 rounded-l-lg">Form Name</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-center">Responses</th>
                        <th className="py-2.5 px-3">Last Updated</th>
                        <th className="py-2.5 pl-3 pr-3 text-right rounded-r-lg">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E7F0]/70 text-xs">
                      {paginatedForms.map((form, idx) => {
                        const tone = ROW_ICON_TONES[idx % ROW_ICON_TONES.length];
                        const isPublished = form.status === 'published';
                        const openUpward =
                          paginatedForms.length >= 3 && idx >= paginatedForms.length - 2;

                        return (
                          <tr
                            key={form.id}
                            className="hover:bg-[#F5F6FA]/80 transition-colors group"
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
                                    className="font-semibold text-[#172033] hover:text-[#635BDB] transition-colors truncate block"
                                    title={form.title}
                                  >
                                    {form.title}
                                  </Link>
                                  <span className="text-[11px] text-[#68738A] block truncate">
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
                                className="inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-md bg-[#F5F6FA] hover:bg-[#EEEAFE] border border-[#E3E7F0] hover:border-[#DDD5FA] font-semibold text-[#172033] hover:text-[#4B42B8] transition-colors tabular-nums"
                                title="View Responses"
                              >
                                {Number(form.responseCount || 0).toLocaleString()}
                              </Link>
                            </td>

                            <td className="py-3.5 px-3 text-[#68738A] font-medium whitespace-nowrap">
                              {formatRelativeTime(form.updatedAt || form.createdAt)}
                            </td>

                            <td className="py-3.5 pl-3 pr-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <Tooltip content="Open Studio">
                                  <Link to={`/forms/${form.id}/builder`}>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-[#68738A] hover:text-[#635BDB] hover:bg-[#EEEAFE]"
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
                                      className="h-8 w-8 rounded-lg text-[#68738A] hover:text-[#117A84] hover:bg-[#E7F8FA]"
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
                                      className="h-8 w-8 rounded-lg text-[#68738A] hover:text-[#635BDB] hover:bg-[#EEEAFE]"
                                      aria-label={`Copy Public Link for ${form.title}`}
                                    >
                                      {copiedId === form.id ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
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
                                      className="h-8 w-8 rounded-lg text-[#68738A] hover:text-[#172033] hover:bg-[#F5F6FA]"
                                      title="More actions"
                                      aria-label={`Actions for ${form.title}`}
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="right"
                                    className={`w-48 border-[#E3E7F0] ${openUpward ? 'bottom-full mb-2 mt-0' : ''}`}
                                  >
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/builder`)}
                                      className="text-[#172033] hover:bg-[#EEEAFE] hover:text-[#4B42B8]"
                                    >
                                      <Settings2 className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                                      Open Studio
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/preview`)}
                                      className="text-[#172033] hover:bg-[#EEEAFE] hover:text-[#4B42B8]"
                                    >
                                      <Palette className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                                      Preview &amp; Theme
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/edit`)}
                                      className="text-[#172033] hover:bg-[#EEEAFE] hover:text-[#4B42B8]"
                                    >
                                      <Edit className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                                      Edit Form Info
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => navigate(`/forms/${form.id}/responses`)}
                                      className="text-[#172033] hover:bg-[#E7F8FA] hover:text-[#117A84]"
                                    >
                                      <BarChart3 className="h-3.5 w-3.5 mr-2 text-[#20B8C5]" />
                                      View Responses
                                    </DropdownMenuItem>
                                    {isPublished && (
                                      <DropdownMenuItem
                                        onClick={() => copyShareLink(form)}
                                        className="text-[#172033] hover:bg-[#EEEAFE] hover:text-[#4B42B8]"
                                      >
                                        <Copy className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                        {copiedId === form.id ? 'Copied Link!' : 'Copy Public Link'}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => setFormToDelete(form)}
                                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
                        className="rounded-xl border border-[#E3E7F0] bg-[#F5F6FA]/70 p-3.5 space-y-3"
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
                                className="text-sm font-semibold text-[#172033] truncate block"
                              >
                                {form.title}
                              </Link>
                              <p className="text-[11px] text-[#68738A]">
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

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E3E7F0]">
                          <Link
                            to={`/forms/${form.id}/responses`}
                            className="font-semibold text-[#635BDB] flex items-center gap-1"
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
                              <Button variant="outline" size="icon" className="h-8 w-8 border-[#E3E7F0]" title="Preview">
                                <Palette className="h-3.5 w-3.5 text-[#635BDB]" />
                              </Button>
                            </Link>
                            <Link to={`/forms/${form.id}/edit`}>
                              <Button variant="outline" size="icon" className="h-8 w-8 border-[#E3E7F0]" title="Edit">
                                <Edit className="h-3.5 w-3.5 text-[#68738A]" />
                              </Button>
                            </Link>
                            {isPublished && (
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => copyShareLink(form)}
                                className="h-8 w-8 border-[#E3E7F0]"
                                title="Copy Share Link"
                              >
                                {copiedId === form.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5 text-[#68738A]" />
                                )}
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setFormToDelete(form)}
                              className="h-8 w-8 text-rose-600 hover:bg-rose-50"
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
                  <div className="pt-3 border-t border-[#E3E7F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#68738A]">
                    <span>
                      Showing{' '}
                      <strong className="text-[#172033]">
                        {(formsPage - 1) * FORMS_PER_PAGE + 1}
                      </strong>
                      –
                      <strong className="text-[#172033]">
                        {Math.min(formsPage * FORMS_PER_PAGE, filteredForms.length)}
                      </strong>{' '}
                      of <strong className="text-[#172033]">{filteredForms.length}</strong> forms
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setFormsPage((p) => Math.max(1, p - 1))}
                        disabled={formsPage <= 1}
                        className="h-8 w-8 rounded-lg border border-[#E3E7F0] flex items-center justify-center hover:bg-[#F5F6FA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Previous forms page"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      {Array.from({ length: totalFormPages }, (_, idx) => idx + 1).map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => setFormsPage(pg)}
                          className={`h-8 min-w-[2rem] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            pg === formsPage
                              ? 'bg-[#635BDB] text-white'
                              : 'text-[#68738A] hover:bg-[#EEEAFE] hover:text-[#4B42B8]'
                          }`}
                        >
                          {pg}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormsPage((p) => Math.min(totalFormPages, p + 1))}
                        disabled={formsPage >= totalFormPages}
                        className="h-8 w-8 rounded-lg border border-[#E3E7F0] flex items-center justify-center hover:bg-[#F5F6FA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
            className="xl:col-span-4 bg-white rounded-xl border border-[#E3E7F0] shadow-card p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#172033]">
                  Recent Activity
                </h2>
                <p className="text-[11px] text-[#68738A]">
                  Latest submissions and form updates.
                </p>
              </div>
              <Badge variant="brand" className="text-[11px] font-semibold px-2.5 py-0.5">
                {loading ? '—' : `${totalResponsesCount.toLocaleString()} Total`}
              </Badge>
            </div>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-1">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-4/5 bg-slate-200 rounded" />
                      <div className="h-2.5 w-1/2 bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivityForms.length === 0 ? (
              <div className="rounded-xl bg-[#F5F6FA] border border-dashed border-[#E3E7F0] p-6 text-center space-y-2">
                <Send className="h-5 w-5 text-[#635BDB] mx-auto" />
                <p className="text-xs font-semibold text-[#172033]">No recent workspace activity</p>
                <p className="text-[11px] text-[#68738A]">
                  Create and publish a form to start tracking submissions and updates here.
                </p>
              </div>
            ) : (
              <div className="relative space-y-1 pl-0.5 before:content-[''] before:absolute before:left-[18px] before:top-4 before:bottom-4 before:w-px before:bg-[#E3E7F0]">
                {recentActivityForms.map((f) => {
                  const hasResp = Boolean(f.lastResponseAt);
                  const isPub = f.status === 'published';
                  const iconStyle = hasResp
                    ? {
                        bg: 'bg-[#E7F8FA]',
                        text: 'text-[#117A84]',
                        border: 'border-[#B9ECEF]',
                        Icon: Inbox,
                      }
                    : isPub
                    ? {
                        bg: 'bg-emerald-50',
                        text: 'text-emerald-600',
                        border: 'border-emerald-200',
                        Icon: CheckCircle2,
                      }
                    : {
                        bg: 'bg-[#EEEAFE]',
                        text: 'text-[#635BDB]',
                        border: 'border-[#DDD5FA]',
                        Icon: Edit,
                      };
                  const IconComp = iconStyle.Icon;

                  return (
                    <Link
                      key={f.id}
                      to={hasResp ? `/forms/${f.id}/responses` : `/forms/${f.id}/builder`}
                      className="relative flex items-start gap-3 p-2 -mx-1 rounded-xl hover:bg-[#F5F6FA] transition-colors group"
                    >
                      <div
                        className={`relative z-10 h-9 w-9 rounded-full ${iconStyle.bg} ${iconStyle.text} border ${iconStyle.border} ring-4 ring-white flex items-center justify-center shrink-0 mt-0.5`}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-xs font-semibold text-[#172033] group-hover:text-[#635BDB] transition-colors line-clamp-2 leading-snug">
                          {hasResp
                            ? `Submissions collected for ${f.title}`
                            : isPub
                            ? `${f.title} is live & published`
                            : `${f.title} saved as draft`}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-[#68738A]">
                          <span>
                            {hasResp
                              ? formatRelativeTime(f.lastResponseAt)
                              : formatRelativeTime(f.updatedAt || f.createdAt)}
                          </span>
                          <span className="font-semibold text-[#4B42B8] bg-[#EEEAFE]/80 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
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
            <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-3">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-slate-900">
              Delete Custom Form?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-slate-900">&quot;{formToDelete?.title}&quot;</strong>? This
              action is permanent and will remove all form fields and respondent submissions.
              {!isPro && (
                <span className="block mt-2 font-semibold text-rose-600">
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
            <div className="h-12 w-12 rounded-xl bg-[#EEEAFE] border border-[#DDD5FA] text-[#635BDB] flex items-center justify-center mb-3">
              <Sparkles className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#172033]">
              Upgrade to CloudForms Pro
            </DialogTitle>
            <DialogDescription className="text-xs text-[#68738A] mt-1 leading-relaxed">
              Unlock unlimited form creations, advanced response collection, and premium themes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 my-4">
            <div className="flex items-start space-x-2.5 text-xs text-slate-900">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Form Creations</strong> — No lifetime or monthly form caps.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-slate-900">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Unlimited Responses</strong> — Collect and export unrestricted respondent submissions.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-slate-900">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>AES-256-GCM Encryption</strong> — Protect sensitive PAN &amp; Aadhaar fields.
              </span>
            </div>
            <div className="flex items-start space-x-2.5 text-xs text-slate-900">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Custom Branding &amp; Presets</strong> — Remove branding watermark and customize styles.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 my-4">
            <div className="p-3.5 bg-[#F5F6FA] rounded-xl border border-[#E3E7F0] text-center">
              <p className="text-xs font-bold text-[#172033]">Pro Monthly</p>
              <p className="text-lg font-bold text-[#635BDB] mt-0.5">
                ₹299<span className="text-[10px] text-[#68738A] font-normal">/mo</span>
              </p>
              <p className="text-[10px] text-[#68738A] mt-0.5">Cancel anytime</p>
            </div>
            <div className="p-3.5 bg-[#EEEAFE]/80 rounded-xl border border-[#DDD5FA] text-center relative overflow-hidden">
              <div className="text-[9px] font-bold uppercase bg-[#635BDB] text-white py-0.5 px-2.5 rounded-full inline-block mb-0.5">
                Save 16%
              </div>
              <p className="text-xs font-bold text-[#172033]">Pro Yearly</p>
              <p className="text-lg font-bold text-[#635BDB]">
                ₹2,999<span className="text-[10px] text-[#68738A] font-normal">/yr</span>
              </p>
              <p className="text-[10px] text-emerald-600 font-semibold">2 months free</p>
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
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-3">
              <AlertCircle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-slate-900">
              Cancel Pro Subscription?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              Review the details below before confirming cancellation.
            </DialogDescription>
          </DialogHeader>

          {cancelError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{cancelError}</span>
            </div>
          )}

          {cancelSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{cancelSuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Pro Access Kept Until Period End:</strong>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  You keep full Pro privileges and unlimited forms until{' '}
                  <strong className="text-slate-900">
                    {subscription?.subscription?.currentPeriodEnd
                      ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'the end of your current cycle'}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Zero Data Loss:</strong>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  All your existing forms, custom fields, and submitted responses remain completely safe and operational.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">No Further Billing:</strong>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Your recurring payment mandate will be stopped. You will never be charged again.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-2.5">
              <Info className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#172033]">Free Tier Reversion:</strong>
                <p className="text-[11px] text-[#68738A] mt-0.5">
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
        <DialogContent className="max-w-md bg-white rounded-xl p-6 border border-[#E3E7F0]">
          <DialogHeader>
            <div className="h-12 w-12 rounded-xl bg-[#EEEAFE] border border-[#DDD5FA] text-[#635BDB] flex items-center justify-center mb-3">
              <RefreshCw className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#172033]">
              Retry Subscription Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#68738A] mt-1">
              Re-authorize your recurring subscription to restore full Pro access immediately.
            </DialogDescription>
          </DialogHeader>

          {retryError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{retryError}</span>
            </div>
          )}

          {retrySuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{retrySuccess}</span>
            </div>
          )}

          <div className="space-y-3 my-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-slate-500 font-medium">Subscription Plan</span>
              <span className="font-bold text-slate-900">
                {paymentStatus?.plan?.name || subscription?.plan?.name || 'Pro Plan'}
              </span>
            </div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-slate-500 font-medium">Amount Due</span>
              <span className="font-bold text-slate-900 text-sm">
                ₹
                {paymentStatus?.plan?.price
                  ? paymentStatus.plan.price / 100
                  : subscription?.plan?.price
                  ? subscription.plan.price / 100
                  : 299}
              </span>
            </div>
            {paymentStatus?.latestFailure?.failureReason && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                <strong>Previous Failure:</strong> {paymentStatus.latestFailure.failureReason}
              </div>
            )}
            <div className="text-[11px] text-slate-500 space-y-1.5 pt-1">
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#16A36A] mr-1.5 shrink-0" />
                Supports UPI AutoPay mandates and Credit/Debit Cards
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#16A36A] mr-1.5 shrink-0" />
                Instantly restores unlimited form creation &amp; Pro features
              </p>
              <p className="flex items-center">
                <Check className="h-3.5 w-3.5 text-[#16A36A] mr-1.5 shrink-0" />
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
    </WorkspaceShell>
  );
};

export default Dashboard;
