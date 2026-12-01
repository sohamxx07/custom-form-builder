import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import WorkspaceShell from '../components/WorkspaceShell';
import DashboardSubscriptionSection from '../components/DashboardSubscriptionSection';
import { subscriptionService } from '../services/subscriptionService';
import { paymentService } from '../services/paymentService';
import { loadRazorpay } from '../utils/loadRazorpay';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Search,
  FileText,
  CheckCircle2,
  Clock,
  Settings2,
  BarChart3,
  Edit,
  Trash2,
  Copy,
  Check,
  LayoutDashboard,
  FolderOpen,
  Cloud,
  LogOut,
  Menu,
  X,
  Eye,
  Palette,
  Sparkles,
  AlertCircle,
  History,
  CreditCard,
  Download,
  FileDown,
  Receipt,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Info,
  Lock,
  ArrowRight,
  Smartphone,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Forms state
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'draft'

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

  // Delete modal state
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
          color: '#5428D8',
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
        description: `CloudForms Pro - Manual Renewal`,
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
            alert('Pro workspace renewed successfully!');
          } catch (verifyErr) {
            alert(verifyErr.response?.data?.message || 'Payment signature verification failed.');
          } finally {
            setManualRenewing(false);
          }
        },
        modal: {
          ondismiss: () => setManualRenewing(false),
        },
        theme: { color: '#5428D8' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        alert(resp.error?.description || 'Renewal payment failed.');
        setManualRenewing(false);
      });
      rzp.open();
    } catch (err) {
      setManualRenewing(false);
      alert(err.response?.data?.message || err.message || 'Failed to start manual renewal.');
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
    } catch (err) {
      console.error('Failed to download invoice:', err);
      alert(err.response?.data?.message || 'Failed to download receipt PDF. Please try again.');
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
      setForms((prev) => prev.filter((f) => f.id !== formToDelete.id));
      setFormToDelete(null);
      // Refresh usage details after form deletion
      fetchSubscription();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete form.');
    } finally {
      setDeleting(false);
    }
  };

  const copyShareLink = (form) => {
    if (!form.slug) return;
    const url = `${window.location.origin}/public/forms/${form.slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form.id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  };

  // Metrics
  const totalCount = forms.length;
  const publishedCount = forms.filter((f) => f.status === 'published').length;
  const draftCount = forms.filter((f) => f.status !== 'published').length;
  const totalResponsesCount = forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0);
  const recentActivityForms = [...forms]
    .sort((a, b) => {
      const aDate = new Date(a.lastResponseAt || a.updatedAt || a.createdAt).getTime();
      const bDate = new Date(b.lastResponseAt || b.updatedAt || b.createdAt).getTime();
      return bDate - aDate;
    })
    .slice(0, 5);

  // Subscription helpers
  const isPro = subscription?.subscription?.isPro ?? false;
  const canCreateForm = subscription?.usage?.canCreateForm ?? true;
  const lifetimeFormsCreated = subscription?.usage?.lifetimeFormsCreated ?? 0;
  const formLimit = subscription?.plan?.formLimit ?? 5;
  const remainingForms = subscription?.usage?.remainingForms ?? 5;
  const isScheduledForCancellation = Boolean(subscription?.subscription?.cancelAtPeriodEnd);
  const isManual = subscription?.subscription?.billingMethod === 'manual';
  const inGracePeriod = Boolean(paymentStatus?.gracePeriod?.inGracePeriod || subscription?.subscription?.inGracePeriod);
  const remainingGraceHours = paymentStatus?.gracePeriod?.remainingHours || 72;
  const daysRemaining = subscription?.subscription?.currentPeriodEnd
    ? Math.max(
        0,
        Math.ceil(
          (new Date(subscription.subscription.currentPeriodEnd) - new Date()) /
            (1000 * 60 * 60 * 24)
        )
      )
    : null;

  // Filtered forms
  const filteredForms = forms.filter((form) => {
    const matchesQuery =
      form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (form.description && form.description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesQuery) return false;

    if (statusFilter === 'published') return form.status === 'published';
    if (statusFilter === 'draft') return form.status !== 'published';
    return true;
  });

  const dashboardSidebarFilters = (
    <div className="space-y-1.5">
      <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-300/60 mb-2">
        Filter Forms
      </p>

      <button
        type="button"
        onClick={() => setStatusFilter('all')}
        className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
          statusFilter === 'all'
            ? 'bg-white/15 text-white'
            : 'text-indigo-200/80 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <FolderOpen className="h-3.5 w-3.5" />
          All Forms
        </span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/15 text-white font-bold">
          {totalCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('published')}
        className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
          statusFilter === 'published'
            ? 'bg-[#16A36A] text-white'
            : 'text-indigo-200/80 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Published
        </span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/15 text-white font-bold">
          {publishedCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setStatusFilter('draft')}
        className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
          statusFilter === 'draft'
            ? 'bg-amber-500 text-white'
            : 'text-indigo-200/80 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5" />
          Drafts
        </span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/15 text-white font-bold">
          {draftCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setShowPaymentHistory(true);
          if (payments.length === 0) {
            fetchPayments(1, 'all');
          }
          setTimeout(() => {
            document.getElementById('subscription-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 50);
        }}
        className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all text-indigo-200/80 hover:text-white hover:bg-white/10 cursor-pointer mt-1"
      >
        <span className="flex items-center gap-2">
          <Receipt className="h-3.5 w-3.5" />
          Payment Invoices
        </span>
      </button>
    </div>
  );

  return (
    <WorkspaceShell
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search forms by title or description..."
      subscriptionData={subscription}
      sidebarExtra={dashboardSidebarFilters}
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* HERO WELCOME BANNER */}
        <div
          className="relative rounded-2xl px-6 py-6 sm:px-8 sm:py-7 text-white overflow-hidden shadow-brand"
          style={{
            background: 'linear-gradient(135deg, #5428D8 0%, #4450E2 58%, #3978E8 100%)',
          }}
        >
          <div className="absolute -right-10 -top-14 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                <LayoutDashboard className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Welcome back, {user?.name || 'Creator'}
                  </h1>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">
                    {isPro ? 'Pro Workspace' : 'Free Plan'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-indigo-100/90 mt-1">
                  Manage your custom forms, customize visual themes, and track respondent analytics in one workspace.
                </p>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2.5 shrink-0">
              {canCreateForm ? (
                <Link to="/forms/new">
                  <button
                    type="button"
                    className="h-10 px-5 rounded-full bg-white text-[#19164B] hover:bg-[#F1EEFF] font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 text-[#5428D8]" />
                    <span>Create New Form</span>
                  </button>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="h-10 px-5 rounded-full bg-white text-[#19164B] hover:bg-[#F1EEFF] font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#5428D8]" />
                  <span>Upgrade to Pro</span>
                </button>
              )}
              <Link to="/pricing">
                <button
                  type="button"
                  className="h-10 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Plans &amp; Billing</span>
                </button>
              </Link>
            </div>
          </div>
        </div>

          {/* Form Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Card 1: Total Forms */}
            <Card className="border-[#E3DCFF] shadow-card bg-white hover:shadow-md transition-all">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
                    Total Forms
                  </p>
                  <p className="text-3xl font-black text-[#19164B] mt-1">
                    {loading ? '—' : totalCount}
                  </p>
                  <p className="text-[11px] text-[#5428D8] font-semibold mt-1">
                    Active creator workspaces
                  </p>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center border border-[#DDD6FE]">
                  <FileText className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Published */}
            <Card className="border-[#E3DCFF] shadow-card bg-white hover:shadow-md transition-all">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
                    Published &amp; Live
                  </p>
                  <p className="text-3xl font-black text-[#16A36A] mt-1">
                    {loading ? '—' : publishedCount}
                  </p>
                  <p className="text-[11px] text-[#16A36A] font-semibold mt-1">
                    Accepting respondent submissions
                  </p>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-[#ECFDF5] text-[#16A36A] flex items-center justify-center border border-[#16A36A]/20">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Drafts */}
            <Card className="border-[#E3DCFF] shadow-card bg-white hover:shadow-md transition-all sm:col-span-2 lg:col-span-1">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5E5B85]">
                    Draft Forms
                  </p>
                  <p className="text-3xl font-black text-[#3978E8] mt-1">
                    {loading ? '—' : draftCount}
                  </p>
                  <p className="text-[11px] text-[#3978E8] font-semibold mt-1">
                    In development / testing
                  </p>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-[#EFF6FF] text-[#3978E8] flex items-center justify-center border border-[#3978E8]/20">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Forms Management Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-[#19164B]">
                  {statusFilter === 'all'
                    ? 'All Custom Forms'
                    : statusFilter === 'published'
                    ? 'Published Forms'
                    : 'Draft Forms'}{' '}
                  ({filteredForms.length})
                </h2>
              </div>

              {/* Status Tabs */}
              <div className="flex items-center bg-white border border-[#E3DCFF] rounded-xl p-1 shadow-2xs self-start sm:self-auto">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-[#5428D8] text-white shadow-xs'
                      : 'text-[#5E5B85] hover:text-[#19164B]'
                  }`}
                >
                  All ({totalCount})
                </button>
                <button
                  onClick={() => setStatusFilter('published')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'published'
                      ? 'bg-[#16A36A] text-white shadow-xs'
                      : 'text-[#5E5B85] hover:text-[#19164B]'
                  }`}
                >
                  Published ({publishedCount})
                </button>
                <button
                  onClick={() => setStatusFilter('draft')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'draft'
                      ? 'bg-[#3978E8] text-white shadow-xs'
                      : 'text-[#5E5B85] hover:text-[#19164B]'
                  }`}
                >
                  Drafts ({draftCount})
                </button>
              </div>
            </div>

            {/* Forms Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-48 rounded-2xl bg-white border border-[#E3DCFF] p-5 shadow-xs animate-pulse space-y-3"
                  >
                    <div className="h-5 w-24 bg-[#F1EEFF] rounded-full" />
                    <div className="h-6 w-3/4 bg-[#E3DCFF]/70 rounded-lg" />
                    <div className="h-4 w-full bg-[#F1EEFF] rounded" />
                    <div className="h-8 w-full bg-[#FAF9FF] rounded-xl mt-4" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl text-center space-y-2">
                <p className="font-bold text-sm">Failed to load forms</p>
                <p className="text-xs">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchForms} className="mt-2 text-xs">
                  Try Again
                </Button>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-[#C7BFFF] p-12 text-center space-y-4 shadow-card">
                <div className="h-16 w-16 bg-[#F1EEFF] text-[#5428D8] rounded-3xl mx-auto flex items-center justify-center border border-[#DDD6FE]">
                  <FolderOpen className="h-8 w-8" />
                </div>
                <div className="max-w-xs mx-auto space-y-1">
                  <p className="text-base font-bold text-[#19164B]">No forms found</p>
                  <p className="text-xs text-[#5E5B85]">
                    {searchQuery
                      ? 'No forms match your search query.'
                      : statusFilter !== 'all'
                      ? `You don't have any ${statusFilter} forms yet.`
                      : 'Get started by creating your very first custom interactive form.'}
                  </p>
                </div>
                {canCreateForm ? (
                  <Link to="/forms/new">
                    <Button className="text-xs h-9 font-semibold rounded-xl">
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Create New Form
                    </Button>
                  </Link>
                ) : (
                  <Button
                    onClick={() => navigate('/pricing')}
                    className="bg-gradient-to-r from-[#5428D8] to-[#3978E8] text-white text-xs h-9 font-semibold rounded-xl"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    Upgrade to Create More Forms
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredForms.map((form) => (
                  <Card
                    key={form.id}
                    className="border-[#E3DCFF] shadow-card hover:shadow-brand transition-all hover:border-[#5428D8]/50 bg-white flex flex-col justify-between group rounded-2xl overflow-hidden"
                  >
                    <CardHeader className="p-5 pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge
                          variant="secondary"
                          className={
                            form.status === 'published'
                              ? 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25 text-[10px] font-bold tracking-wider uppercase'
                              : 'bg-[#F1EEFF] text-[#5428D8] border-[#DDD6FE] text-[10px] font-bold tracking-wider uppercase'
                          }
                        >
                          {form.status === 'published' ? 'Live' : 'Draft'}
                        </Badge>
                        <span className="text-[11px] text-[#8E8AB0] font-medium">
                          {new Date(form.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <Link to={`/forms/${form.id}/builder`}>
                        <CardTitle className="text-base font-bold text-[#19164B] group-hover:text-[#5428D8] transition-colors line-clamp-1">
                          {form.title}
                        </CardTitle>
                      </Link>
                      <CardDescription className="text-xs text-[#5E5B85] line-clamp-2 mt-1 min-h-[2rem]">
                        {form.description || 'No description provided.'}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="px-5 py-2 space-y-2.5">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF9FF] text-xs text-[#19164B] border border-[#E3DCFF]">
                        <span className="font-semibold text-[#5E5B85] flex items-center">
                          <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#5428D8]" />
                          Responses
                        </span>
                        <span className="font-black text-[#5428D8] bg-[#F1EEFF] px-2.5 py-0.5 rounded-md border border-[#DDD6FE] text-[11px]">
                          {form.responseCount || 0}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link to={`/forms/${form.id}/builder`} className="flex-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="w-full h-9 text-xs font-bold"
                          >
                            <Settings2 className="h-3.5 w-3.5 mr-1.5" />
                            Open Studio
                          </Button>
                        </Link>
                        <Link to={`/forms/${form.id}/preview`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 px-3 text-xs"
                            title="Preview & Theme"
                          >
                            <Palette className="h-3.5 w-3.5 text-[#5428D8]" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>

                    <CardFooter className="p-3.5 px-5 border-t border-[#F1EEFF] bg-[#FAF9FF]/70 flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1">
                        <Link to={`/forms/${form.id}/edit`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-[#5E5B85] hover:text-[#5428D8] hover:bg-[#F1EEFF] rounded-xl"
                            title="Edit Form Info"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </Link>

                        <Link to={`/forms/${form.id}/responses`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-[#5E5B85] hover:text-[#5428D8] hover:bg-[#F1EEFF] rounded-xl"
                            title="View Submissions"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                          </Button>
                        </Link>

                        {form.status === 'published' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyShareLink(form)}
                            className="h-9 w-9 text-[#5E5B85] hover:text-[#5428D8] hover:bg-[#F1EEFF] rounded-xl"
                            title="Copy Public Link"
                          >
                            {copiedId === form.id ? (
                              <Check className="h-3.5 w-3.5 text-[#16A36A]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setFormToDelete(form)}
                        className="h-9 w-9 text-[#8E8AB0] hover:text-rose-600 hover:bg-rose-50 rounded-xl"
                        title="Delete Form"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* 4. Responses & Recent Activity Section */}
          <section aria-label="Responses and Recent Activity" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#19164B]">
                  Responses &amp; Recent Activity
                </h2>
                <p className="text-xs text-[#5E5B85]">
                  Latest submission totals and form updates across your workspace.
                </p>
              </div>
              <Badge className="bg-[#F1EEFF] text-[#5428D8] border-[#DDD6FE] text-xs font-bold px-3 py-1 self-start sm:self-auto">
                {loading ? '—' : `${totalResponsesCount} Total Responses`}
              </Badge>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E3DCFF] p-5 shadow-card animate-pulse space-y-3">
                <div className="h-4 w-48 bg-slate-200 rounded" />
                <div className="h-10 w-full bg-slate-100 rounded-xl" />
              </div>
            ) : recentActivityForms.length === 0 ? (
              <Card className="border-[#E3DCFF] bg-white shadow-card">
                <CardContent className="p-6 text-center text-xs text-[#5E5B85]">
                  Create and publish a form to start collecting respondent submissions and activity metrics.
                </CardContent>
              </Card>
            ) : (
              <Card className="border-[#E3DCFF] bg-white shadow-card overflow-hidden">
                <div className="divide-y divide-[#F1EEFF]">
                  {recentActivityForms.map((f) => (
                    <div
                      key={f.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9FF]/80 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#19164B] truncate max-w-md">
                            {f.title}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              f.status === 'published'
                                ? 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {f.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5E5B85]">
                          {f.lastResponseAt
                            ? `Last submission: ${new Date(f.lastResponseAt).toLocaleString()}`
                            : `Last updated: ${new Date(f.updatedAt || f.createdAt).toLocaleDateString()}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold text-[#19164B] bg-[#F1EEFF] border border-[#DDD6FE] px-2.5 py-1 rounded-lg">
                          {Number(f.responseCount || 0)}{' '}
                          {Number(f.responseCount || 0) === 1 ? 'Response' : 'Responses'}
                        </span>
                        <Link to={`/forms/${f.id}/responses`}>
                          <Button variant="outline" size="sm" className="h-8 text-xs font-semibold">
                            <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#5428D8]" />
                            View Responses
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </section>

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
              <DialogTitle className="text-xl font-bold text-[#19164B]">
                Delete Custom Form?
              </DialogTitle>
              <DialogDescription className="text-xs text-[#5E5B85] mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-[#19164B]">"{formToDelete?.title}"</strong>? This action is permanent and will remove all form fields and respondent submissions.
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
              <div className="h-12 w-12 rounded-2xl bg-[#F1EEFF] border border-[#DDD6FE] text-[#5428D8] flex items-center justify-center mb-3">
                <Sparkles className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-bold text-[#19164B]">
                Upgrade to CloudForms Pro
              </DialogTitle>
              <DialogDescription className="text-xs text-[#5E5B85] mt-1 leading-relaxed">
                Unlock unlimited form creations, advanced response collection, and premium themes.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 my-4">
              <div className="flex items-start space-x-2.5 text-xs text-[#19164B]">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <span><strong>Unlimited Form Creations</strong> — No lifetime or monthly form caps.</span>
              </div>
              <div className="flex items-start space-x-2.5 text-xs text-[#19164B]">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <span><strong>Unlimited Responses</strong> — Collect and export unrestricted respondent submissions.</span>
              </div>
              <div className="flex items-start space-x-2.5 text-xs text-[#19164B]">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <span><strong>AES-256-GCM Encryption</strong> — Protect sensitive PAN &amp; Aadhaar fields.</span>
              </div>
              <div className="flex items-start space-x-2.5 text-xs text-[#19164B]">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <span><strong>Custom Branding &amp; Presets</strong> — Remove branding watermark and customize styles.</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 my-4">
              <div className="p-3.5 bg-[#FAF9FF] rounded-xl border border-[#E3DCFF] text-center">
                <p className="text-xs font-bold text-[#19164B]">Pro Monthly</p>
                <p className="text-lg font-black text-[#5428D8] mt-0.5">₹299<span className="text-[10px] text-[#5E5B85] font-normal">/mo</span></p>
                <p className="text-[10px] text-[#7C78A6] mt-0.5">Cancel anytime</p>
              </div>
              <div className="p-3.5 bg-[#F1EEFF]/80 rounded-xl border border-[#5428D8]/30 text-center relative overflow-hidden">
                <div className="text-[9px] font-bold uppercase bg-gradient-to-r from-[#5428D8] to-[#3978E8] text-white py-0.5 px-2.5 rounded-full inline-block mb-0.5">
                  Save 16%
                </div>
                <p className="text-xs font-bold text-[#19164B]">Pro Yearly</p>
                <p className="text-lg font-black text-[#5428D8]">₹2,999<span className="text-[10px] text-[#5E5B85] font-normal">/yr</span></p>
                <p className="text-[10px] text-[#16A36A] font-semibold">2 months free</p>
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
              <DialogTitle className="text-xl font-bold text-[#19164B]">
                Cancel Pro Subscription?
              </DialogTitle>
              <DialogDescription className="text-xs text-[#5E5B85] mt-1">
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
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#16A36A]/30 text-xs text-[#14532D] flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A36A]" />
                <span>{cancelSuccess}</span>
              </div>
            )}

            <div className="space-y-3 my-2 text-xs text-[#5E5B85] bg-[#FAF9FF] p-4 rounded-xl border border-[#E3DCFF]">
              <div className="flex items-start space-x-2.5">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#19164B]">Pro Access Kept Until Period End:</strong>
                  <p className="text-[11px] text-[#5E5B85] mt-0.5">
                    You keep full Pro privileges and unlimited forms until{' '}
                    <strong className="text-[#19164B]">
                      {subscription?.subscription?.currentPeriodEnd
                        ? new Date(subscription.subscription.currentPeriodEnd).toLocaleDateString()
                        : 'the end of your current cycle'}
                    </strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#19164B]">Zero Data Loss:</strong>
                  <p className="text-[11px] text-[#5E5B85] mt-0.5">
                    All your existing forms, custom fields, and submitted responses remain completely safe and operational.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <Check className="h-4 w-4 text-[#16A36A] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#19164B]">No Further Billing:</strong>
                  <p className="text-[11px] text-[#5E5B85] mt-0.5">
                    Your recurring payment mandate will be stopped. You will never be charged again.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <Info className="h-4 w-4 text-[#5428D8] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#19164B]">Free Tier Reversion:</strong>
                  <p className="text-[11px] text-[#5E5B85] mt-0.5">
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
          <DialogContent className="max-w-md bg-white rounded-2xl p-6 border border-[#E3DCFF]">
            <DialogHeader>
              <div className="h-12 w-12 rounded-2xl bg-[#F1EEFF] border border-[#DDD6FE] text-[#5428D8] flex items-center justify-center mb-3">
                <RefreshCw className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-bold text-[#19164B]">
                Retry Subscription Payment
              </DialogTitle>
              <DialogDescription className="text-xs text-[#5E5B85] mt-1">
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
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#16A36A]/30 text-xs text-[#14532D] flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A36A]" />
                <span>{retrySuccess}</span>
              </div>
            )}

            <div className="space-y-3 my-2 text-xs text-[#5E5B85] bg-[#FAF9FF] p-4 rounded-xl border border-[#E3DCFF]">
              <div className="flex items-center justify-between pb-2 border-b border-[#E3DCFF]">
                <span className="text-[#5E5B85] font-medium">Subscription Plan</span>
                <span className="font-bold text-[#19164B]">
                  {paymentStatus?.plan?.name || subscription?.plan?.name || 'Pro Plan'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[#E3DCFF]">
                <span className="text-[#5E5B85] font-medium">Amount Due</span>
                <span className="font-bold text-[#19164B] text-sm">
                  ₹{paymentStatus?.plan?.price ? paymentStatus.plan.price / 100 : (subscription?.plan?.price ? subscription.plan.price / 100 : 299)}
                </span>
              </div>
              {paymentStatus?.latestFailure?.failureReason && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                  <strong>Previous Failure:</strong> {paymentStatus.latestFailure.failureReason}
                </div>
              )}
              <div className="text-[11px] text-[#5E5B85] space-y-1.5 pt-1">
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
