import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { subscriptionService } from '../services/subscriptionService';
import { loadRazorpay } from '../utils/loadRazorpay';
import { Button } from '@/components/ui/button';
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
  Check,
  Sparkles,
  Zap,
  Shield,
  HelpCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  Info,
  Calendar,
  Lock,
} from 'lucide-react';

const PricingPage = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Processing state for checkout
  const [processingPlan, setProcessingPlan] = useState(null);
  // Explicit billing method choice per plan (AutoPay is strictly NOT preselected)
  const [billingMethods, setBillingMethods] = useState({
    pro_monthly: null,
    pro_yearly: null,
  });
  const [noticeModal, setNoticeModal] = useState({ open: false, title: '', message: '', type: 'info' });
  const [successModal, setSuccessModal] = useState({ open: false, planName: '' });

  useEffect(() => {
    fetchPricingData();
  }, [isAuthenticated]);

  const fetchPricingData = async () => {
    setLoading(true);
    setError('');
    try {
      const plansData = await subscriptionService.getPlans();
      setPlans(plansData || []);

      if (isAuthenticated) {
        try {
          const subData = await subscriptionService.getCurrentSubscription();
          setCurrentSub(subData);
        } catch (subErr) {
          console.warn('Could not load current subscription for pricing page:', subErr);
        }
      }
    } catch (err) {
      console.error('Failed to load plans:', err);
      setError('Failed to load subscription plans. Please refresh or try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = async (plan, explicitMethod = null) => {
    if (!isAuthenticated) {
      navigate('/register');
      return;
    }

    if (plan.code === 'free') {
      navigate('/dashboard');
      return;
    }

    const method = explicitMethod || billingMethods[plan.code];
    if (!method) {
      setNoticeModal({
        open: true,
        title: 'Choose Payment Option',
        message:
          'Please select whether you prefer One-Time Manual Payment or AutoPay Recurring Mandate before proceeding.',
        type: 'info',
      });
      return;
    }

    // Check if user is already on this active Pro plan
    if (currentSub?.subscription?.isPro && currentSub?.plan?.code === plan.code) {
      setNoticeModal({
        open: true,
        title: 'Already Subscribed',
        message: `You are currently subscribed to the ${plan.name}. Your workspace already enjoys unlimited forms and all Pro features.`,
        type: 'info',
      });
      return;
    }

    setProcessingPlan(`${plan.code}_${method}`);
    try {
      // 1. Dynamically load Razorpay SDK
      const isLoaded = await loadRazorpay();
      if (!isLoaded || typeof window.Razorpay === 'undefined') {
        throw new Error('Unable to initialize the Razorpay checkout modal. Please check your internet connection.');
      }

      if (method === 'manual') {
        // --- 1. MANUAL ONE-TIME PAYMENT FLOW (Orders API) ---
        const orderRes = await subscriptionService.createManualOrder(plan.code);
        const { checkout } = orderRes;

        if (!checkout || !checkout.orderId || !checkout.key) {
          throw new Error('Incomplete order credentials returned by gateway.');
        }

        const options = {
          key: checkout.key,
          order_id: checkout.orderId,
          amount: checkout.amount,
          currency: checkout.currency || 'INR',
          name: checkout.name || 'CloudForms',
          description: checkout.description || `${plan.name} - One-Time Payment`,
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
                planCode: plan.code,
              });

              setProcessingPlan(null);
              setSuccessModal({
                open: true,
                planName: `${plan.name} (One-Time Manual Payment)`,
              });
              fetchPricingData();
            } catch (verifyErr) {
              console.error('Manual payment signature verification error:', verifyErr);
              setProcessingPlan(null);
              setNoticeModal({
                open: true,
                title: 'Verification Incomplete',
                message:
                  verifyErr.response?.data?.message ||
                  'Payment received but signature verification failed. Please contact support.',
                type: 'error',
              });
            }
          },
          modal: {
            ondismiss: () => {
              setProcessingPlan(null);
            },
          },
          theme: {
            color: '#5428D8',
          },
        };

        const razorpayInstance = new window.Razorpay(options);
        razorpayInstance.on('payment.failed', function (resp) {
          console.error('Payment failed event:', resp.error);
          setNoticeModal({
            open: true,
            title: 'Payment Failed',
            message: resp.error?.description || 'Your payment could not be processed. Please try again.',
            type: 'error',
          });
          setProcessingPlan(null);
        });

        razorpayInstance.open();

      } else {
        // --- 2. AUTOPAY RECURRING MANDATE FLOW (Subscriptions API) ---
        const createRes = await subscriptionService.createSubscription(plan.code);
        const { checkout } = createRes;

        if (!checkout || !checkout.subscriptionId || !checkout.key) {
          throw new Error('Incomplete checkout credentials returned by gateway.');
        }

        const options = {
          key: checkout.key,
          subscription_id: checkout.subscriptionId,
          name: checkout.name || 'CloudForms',
          description: checkout.description || `${plan.name} Subscription`,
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

              setProcessingPlan(null);
              setSuccessModal({ open: true, planName: `${plan.name} (AutoPay Mandate)` });
              fetchPricingData();
            } catch (verifyErr) {
              console.error('Payment signature verification error:', verifyErr);
              setProcessingPlan(null);
              setNoticeModal({
                open: true,
                title: 'Verification Incomplete',
                message:
                  verifyErr.response?.data?.message ||
                  'Payment received but signature verification failed. Please contact support.',
                type: 'error',
              });
            }
          },
          modal: {
            ondismiss: () => {
              setProcessingPlan(null);
            },
          },
          theme: {
            color: '#5428D8',
          },
        };

        const razorpayInstance = new window.Razorpay(options);
        razorpayInstance.on('payment.failed', function (resp) {
          console.error('Payment failed event:', resp.error);
          setNoticeModal({
            open: true,
            title: 'Payment Failed',
            message: resp.error?.description || 'Your payment could not be processed. Please try again.',
            type: 'error',
          });
          setProcessingPlan(null);
        });

        razorpayInstance.open();
      }
    } catch (err) {
      setProcessingPlan(null);
      const status = err.response?.status;
      const errCode = err.response?.data?.error;
      const errMsg = err.response?.data?.message;

      if (
        status === 503 ||
        errCode === 'PLAN_NOT_LINKED' ||
        errCode === 'RAZORPAY_SUBSCRIPTIONS_UNAVAILABLE' ||
        errCode === 'GATEWAY_NOT_CONFIGURED'
      ) {
        setNoticeModal({
          open: true,
          title: 'Gateway Notice: Subscriptions Pending Activation',
          message:
            errMsg ||
            'Razorpay Subscriptions are pending merchant activation. You can select "Manual Payment" right now to activate Pro workspace immediately without waiting!',
          type: 'warning',
        });
      } else if (
        status === 409 ||
        errCode === 'ALREADY_SUBSCRIBED' ||
        errCode === 'ACTIVE_AUTOPAY_EXISTS'
      ) {
        setNoticeModal({
          open: true,
          title: 'Subscription Notice',
          message: errMsg || 'You already have an active subscription.',
          type: 'info',
        });
      } else {
        setNoticeModal({
          open: true,
          title: 'Unable to Initiate Checkout',
          message: errMsg || err.message || 'An unexpected error occurred while preparing checkout.',
          type: 'error',
        });
      }
    }
  };

  // Format monetary amount in INR from paise
  const formatPrice = (paise) => {
    if (!paise || paise === 0) return '₹0';
    return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
  };

  // Helper to determine if a plan card is current
  const isCurrentPlan = (planCode) => {
    if (!currentSub) return false;
    const isPro = currentSub.subscription?.isPro;
    if (planCode === 'free') {
      return !isPro;
    }
    return isPro && currentSub.plan?.code === planCode;
  };

  const pricingContent = (
    <div className={`${isAuthenticated ? '' : 'min-h-screen bg-[#F1EEFF] py-12 px-4 sm:px-6 lg:px-8'}`}>
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header Section */}
        <div
          className="relative rounded-3xl px-6 py-8 sm:px-10 sm:py-10 text-white overflow-hidden shadow-brand text-center"
          style={{
            background: 'linear-gradient(135deg, #21145C 0%, #5428D8 55%, #3978E8 100%)',
          }}
        >
          <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-white/15 border border-white/20 text-indigo-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Simple, Transparent SaaS Pricing
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Plans built for creators, teams, and growing workspaces
            </h1>
            <p className="text-indigo-100/90 text-sm sm:text-base leading-relaxed">
              Start with our generous Free Plan providing 5 lifetime custom forms, or upgrade to Pro for unlimited forms, advanced themes, and priority capabilities.
            </p>
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="max-w-2xl mx-auto p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button size="sm" variant="outline" onClick={fetchPricingData}>
              Retry
            </Button>
          </div>
        )}

        {/* Pricing Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-3xl bg-white border border-slate-200 p-8 animate-pulse space-y-4">
                <div className="h-6 w-24 bg-slate-200 rounded" />
                <div className="h-10 w-36 bg-slate-200 rounded" />
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="space-y-2 pt-6">
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
            {/* 1. Free Plan Card */}
            <Card className="flex flex-col justify-between bg-white border-slate-200/90 rounded-3xl shadow-sm hover:shadow-md transition-all relative">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-slate-900">Free</CardTitle>
                  {isCurrentPlan('free') && (
                    <Badge variant="secondary" className="bg-slate-100 text-slate-700 border-slate-200 font-bold text-xs">
                      Current Plan
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-slate-500 mt-1">
                  Ideal for personal projects, testing, and getting started.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-4xl sm:text-5xl font-black text-slate-900">₹0</span>
                    <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                      / Forever
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Includes 5 lifetime custom forms
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-slate-100 mb-4" />
                <ul className="space-y-3 text-xs text-slate-700">
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>5 Lifetime Forms</strong> creation quota</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>AES-256-GCM Encryption</strong> on PAN & Aadhaar fields</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Unlimited respondent submissions</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>9+ interactive form field types</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Live response analytics & CSV export</span>
                  </li>
                  <li className="flex items-start space-x-3 text-slate-400">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>Deleting forms does not restore quota</span>
                  </li>
                </ul>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                {isAuthenticated ? (
                  <Button
                    variant="outline"
                    className="w-full h-11 rounded-xl font-semibold border-slate-300 text-slate-700"
                    disabled={isCurrentPlan('free')}
                    onClick={() => navigate('/dashboard')}
                  >
                    {isCurrentPlan('free') ? 'Active Free Plan' : 'Go to Dashboard'}
                  </Button>
                ) : (
                  <Link to="/register" className="w-full">
                    <Button variant="outline" className="w-full h-11 rounded-xl font-semibold border-slate-300 text-slate-700 hover:bg-slate-50">
                      Get Started Free
                    </Button>
                  </Link>
                )}
              </CardFooter>
            </Card>

            {/* 2. Pro Monthly Card */}
            <Card className="flex flex-col justify-between bg-white border-slate-200/90 rounded-3xl shadow-sm hover:shadow-md transition-all relative">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-slate-900">Pro Monthly</CardTitle>
                  {isCurrentPlan('pro_monthly') ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold text-xs">
                      Current Plan
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-indigo-50 text-[#4F46E5] border-indigo-100 font-semibold text-xs">
                      Flexible
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-slate-500 mt-1">
                  For active creators requiring unlimited forms and flexible billing.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-4xl sm:text-5xl font-black text-slate-900">₹299</span>
                    <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                      / Month
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Available as one-time payment or auto-renewing AutoPay
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-slate-100 mb-4" />
                <ul className="space-y-3 text-xs text-slate-700">
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Unlimited Custom Forms</strong> — Zero creation caps</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Unlimited Responses</strong> & full CSV export</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>AES-256-GCM Encryption</strong> on sensitive data</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Premium Themes</strong> & custom color palettes</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span>Priority email support</span>
                  </li>
                </ul>

                {/* Explicit Dual Billing Choice */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Select Billing Choice (Required)
                  </p>

                  {/* Choice 1: One-Time Manual Payment */}
                  <label
                    onClick={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'manual' }))}
                    className={`block p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      billingMethods.pro_monthly === 'manual'
                        ? 'border-[#5428D8] bg-[#F1EEFF] ring-1 ring-[#5428D8] shadow-xs'
                        : 'border-[#E3DCFF] hover:border-[#5428D8]/40 bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <input
                          type="radio"
                          name="billing_pro_monthly"
                          checked={billingMethods.pro_monthly === 'manual'}
                          onChange={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'manual' }))}
                          className="text-[#5428D8] focus:ring-[#5428D8] h-3.5 w-3.5"
                        />
                        <span className="text-xs font-bold text-[#19164B]">Manual Payment</span>
                      </div>
                      <Badge variant="secondary" className="text-[10px] px-2 py-0 font-semibold">
                        One-Time
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#5E5B85] mt-1 pl-6 leading-relaxed">
                      One-time payment. <strong>No automatic recurring bank debit.</strong> You must manually renew after 30 days to continue Pro access.
                    </p>
                  </label>

                  {/* Choice 2: AutoPay Recurring Mandate */}
                  <label
                    onClick={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'autopay' }))}
                    className={`block p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      billingMethods.pro_monthly === 'autopay'
                        ? 'border-[#5428D8] bg-[#F1EEFF] ring-1 ring-[#5428D8] shadow-xs'
                        : 'border-[#E3DCFF] hover:border-[#5428D8]/40 bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <input
                          type="radio"
                          name="billing_pro_monthly"
                          checked={billingMethods.pro_monthly === 'autopay'}
                          onChange={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'autopay' }))}
                          className="text-[#5428D8] focus:ring-[#5428D8] h-3.5 w-3.5"
                        />
                        <span className="text-xs font-bold text-[#19164B]">AutoPay Mandate</span>
                      </div>
                      <Badge className="text-[10px] px-2 py-0 font-semibold">
                        Recurring
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#5E5B85] mt-1 pl-6 leading-relaxed">
                      Automatic recurring debits at ₹299/month after mandate authorization (UPI AutoPay or eligible card). Cancel anytime from Dashboard.
                    </p>
                  </label>
                </div>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                <Button
                  onClick={() => handleSelectPlan({ code: 'pro_monthly', name: 'Pro Monthly' })}
                  disabled={
                    processingPlan === 'pro_monthly_manual' ||
                    processingPlan === 'pro_monthly_autopay' ||
                    isCurrentPlan('pro_monthly')
                  }
                  className="w-full h-11 rounded-xl font-semibold shadow-md shadow-[#5428D8]/20"
                >
                  {processingPlan?.startsWith('pro_monthly') ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Preparing Checkout...
                    </>
                  ) : isCurrentPlan('pro_monthly') ? (
                    'Current Plan'
                  ) : billingMethods.pro_monthly === 'manual' ? (
                    'Pay ₹299 Once (Manual Payment)'
                  ) : billingMethods.pro_monthly === 'autopay' ? (
                    'Set Up AutoPay (₹299/mo)'
                  ) : (
                    'Select Payment Choice to Continue'
                  )}
                </Button>
              </CardFooter>
            </Card>

            {/* 3. Pro Yearly Card (Featured) */}
            <Card className="flex flex-col justify-between bg-white border-2 border-[#5428D8] rounded-3xl shadow-brand hover:shadow-brand-lg transition-all relative overflow-hidden">
              {/* Highlight ribbon */}
              <div className="bg-gradient-to-r from-[#5428D8] to-[#3978E8] text-white text-[11px] font-extrabold uppercase tracking-widest text-center py-1.5 px-4 shadow-sm">
                ⭐ Most Popular · Save 16% (2 Months Free)
              </div>

              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center">
                    Pro Yearly
                  </CardTitle>
                  {isCurrentPlan('pro_yearly') ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold text-xs">
                      Current Plan
                    </Badge>
                  ) : (
                    <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-xs border-0">
                      Best Value
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-slate-500 mt-1">
                  Maximum savings for power creators and professional organizations.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-4xl sm:text-5xl font-black text-slate-900">₹2,999</span>
                    <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                      / Year
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-1 font-bold flex items-center">
                    <Zap className="h-3 w-3 mr-1" />
                    Equivalent to ₹250/mo (Save ₹589 annually)
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-slate-100 mb-4" />
                <ul className="space-y-3 text-xs text-slate-700">
                  <li className="flex items-start space-x-3 font-semibold text-slate-900">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Everything in Pro Monthly</strong></span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Unlimited Custom Forms</strong> without restrictions</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>AES-256-GCM Encryption</strong> on sensitive data</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span>Unlimited responses and high-volume data collection</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span>Priority email support & early feature access</span>
                  </li>
                </ul>

                {/* Explicit Dual Billing Choice */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Select Billing Choice (Required)
                  </p>

                  {/* Choice 1: One-Time Manual Payment */}
                  <label
                    onClick={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'manual' }))}
                    className={`block p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      billingMethods.pro_yearly === 'manual'
                        ? 'border-[#5428D8] bg-[#F1EEFF] ring-1 ring-[#5428D8] shadow-xs'
                        : 'border-[#E3DCFF] hover:border-[#5428D8]/40 bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <input
                          type="radio"
                          name="billing_pro_yearly"
                          checked={billingMethods.pro_yearly === 'manual'}
                          onChange={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'manual' }))}
                          className="text-[#5428D8] focus:ring-[#5428D8] h-3.5 w-3.5"
                        />
                        <span className="text-xs font-bold text-[#19164B]">Manual Payment</span>
                      </div>
                      <Badge variant="secondary" className="text-[10px] px-2 py-0 font-semibold">
                        One-Time
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#5E5B85] mt-1 pl-6 leading-relaxed">
                      One-time payment of ₹2,999. <strong>No automatic recurring bank debit.</strong> You must manually renew after 1 year to continue Pro access.
                    </p>
                  </label>

                  {/* Choice 2: AutoPay Recurring Mandate */}
                  <label
                    onClick={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'autopay' }))}
                    className={`block p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      billingMethods.pro_yearly === 'autopay'
                        ? 'border-[#5428D8] bg-[#F1EEFF] ring-1 ring-[#5428D8] shadow-xs'
                        : 'border-[#E3DCFF] hover:border-[#5428D8]/40 bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <input
                          type="radio"
                          name="billing_pro_yearly"
                          checked={billingMethods.pro_yearly === 'autopay'}
                          onChange={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'autopay' }))}
                          className="text-[#5428D8] focus:ring-[#5428D8] h-3.5 w-3.5"
                        />
                        <span className="text-xs font-bold text-[#19164B]">AutoPay Mandate</span>
                      </div>
                      <Badge className="text-[10px] px-2 py-0 font-semibold">
                        Recurring
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#5E5B85] mt-1 pl-6 leading-relaxed">
                      Automatic annual recurring debits at ₹2,999/year after mandate approval (UPI AutoPay or eligible card). Cancel anytime from Dashboard.
                    </p>
                  </label>
                </div>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                <Button
                  onClick={() => handleSelectPlan({ code: 'pro_yearly', name: 'Pro Yearly' })}
                  disabled={
                    processingPlan === 'pro_yearly_manual' ||
                    processingPlan === 'pro_yearly_autopay' ||
                    isCurrentPlan('pro_yearly')
                  }
                  className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-[#5428D8] to-[#3978E8] hover:brightness-110 text-white shadow-lg shadow-[#5428D8]/25"
                >
                  {processingPlan?.startsWith('pro_yearly') ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Preparing Checkout...
                    </>
                  ) : isCurrentPlan('pro_yearly') ? (
                    'Current Plan'
                  ) : billingMethods.pro_yearly === 'manual' ? (
                    'Pay ₹2,999 Once (Manual Payment)'
                  ) : billingMethods.pro_yearly === 'autopay' ? (
                    'Set Up AutoPay (₹2,999/yr)'
                  ) : (
                    'Select Payment Choice to Continue'
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}

        {/* Feature Comparison Table */}
        <div className="max-w-5xl mx-auto pt-10">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900">Compare Plans & Features</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Detailed breakdown of allowances and capabilities across all subscription tiers.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="py-4 px-6 font-bold text-slate-700 w-2/5">Feature</th>
                    <th className="py-4 px-6 font-bold text-slate-700 text-center w-1/5">Free</th>
                    <th className="py-4 px-6 font-bold text-[#4F46E5] text-center w-1/5">Pro Monthly</th>
                    <th className="py-4 px-6 font-bold text-[#4F46E5] text-center w-1/5">Pro Yearly</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Lifetime Form Creations</td>
                    <td className="py-4 px-6 text-center text-slate-600 font-medium">5 Forms Total</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Unlimited</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Deleting Forms Policy</td>
                    <td className="py-4 px-6 text-center text-slate-500">Does not restore quota</td>
                    <td className="py-4 px-6 text-center text-slate-500">N/A (Unlimited)</td>
                    <td className="py-4 px-6 text-center text-slate-500">N/A (Unlimited)</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Field-Level Data Encryption</td>
                    <td className="py-4 px-6 text-center text-slate-700">AES-256-GCM Included</td>
                    <td className="py-4 px-6 text-center text-slate-700">AES-256-GCM Included</td>
                    <td className="py-4 px-6 text-center text-slate-700">AES-256-GCM Included</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Respondent Submissions</td>
                    <td className="py-4 px-6 text-center text-slate-700">Unlimited</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Unlimited</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Export Responses (CSV)</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Theme Styling & Presets</td>
                    <td className="py-4 px-6 text-center text-slate-600">Standard Presets</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Full Presets & Themes</td>
                    <td className="py-4 px-6 text-center text-emerald-600 font-bold">Full Presets & Themes</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Customer Support</td>
                    <td className="py-4 px-6 text-center text-slate-600">Standard</td>
                    <td className="py-4 px-6 text-center text-slate-900 font-semibold">Priority Email</td>
                    <td className="py-4 px-6 text-center text-slate-900 font-semibold">Priority Email</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-slate-800">Billing Cycle</td>
                    <td className="py-4 px-6 text-center text-slate-500">None (Free)</td>
                    <td className="py-4 px-6 text-center text-slate-700">Monthly Recurring</td>
                    <td className="py-4 px-6 text-center text-slate-700">Yearly Recurring</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Security & FAQ Section */}
        <div className="max-w-4xl mx-auto pt-8 border-t border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
              <div className="h-10 w-10 mx-auto rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center mb-2">
                <Shield className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-slate-900">Enterprise Security</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                AES-256-GCM authenticated encryption protects PAN and Aadhaar records in your database.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
              <div className="h-10 w-10 mx-auto rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-slate-900">Secure Payments</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Processed via Razorpay with encrypted payment signatures and instant webhook synchronization.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
              <div className="h-10 w-10 mx-auto rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
                <Calendar className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-slate-900">Cancel Anytime</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                No long-term contracts. Your Pro subscription remains active until the end of your billing cycle.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Gateway Notice / Error Modal */}
      <Dialog
        open={noticeModal.open}
        onOpenChange={(open) => setNoticeModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <div
              className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-3 ${
                noticeModal.type === 'warning'
                  ? 'bg-amber-50 text-amber-600 border border-amber-100'
                  : noticeModal.type === 'error'
                  ? 'bg-rose-50 text-rose-600 border border-rose-100'
                  : 'bg-indigo-50 text-[#4F46E5] border border-indigo-100'
              }`}
            >
              {noticeModal.type === 'warning' ? (
                <AlertCircle className="h-6 w-6" />
              ) : noticeModal.type === 'error' ? (
                <AlertCircle className="h-6 w-6" />
              ) : (
                <Info className="h-6 w-6" />
              )}
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {noticeModal.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 leading-relaxed mt-2">
              {noticeModal.message}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-5">
            <Button
              className="w-full sm:w-auto text-xs h-9 rounded-xl font-medium"
              onClick={() => setNoticeModal((prev) => ({ ...prev, open: false }))}
            >
              Understood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Modal */}
      <Dialog
        open={successModal.open}
        onOpenChange={(open) => setSuccessModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-md rounded-2xl p-6 text-center">
          <div className="h-14 w-14 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Sparkles className="h-7 w-7" />
          </div>
          <DialogTitle className="text-xl font-extrabold text-slate-900">
            Welcome to CloudForms Pro!
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600 mt-2 leading-relaxed">
            Your payment was successfully verified and your <strong>{successModal.planName}</strong> is now active. Your workspace has been upgraded to unlimited form creation.
          </DialogDescription>

          <DialogFooter className="mt-6 sm:justify-center">
            <Button
              className="text-xs h-10 px-6 rounded-xl font-semibold shadow-md shadow-[#5428D8]/20"
              onClick={() => {
                setSuccessModal({ open: false, planName: '' });
                navigate('/dashboard');
              }}
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  if (isAuthenticated) {
    return (
      <WorkspaceShell subscriptionData={currentSub}>
        {pricingContent}
      </WorkspaceShell>
    );
  }

  return pricingContent;
};

export default PricingPage;
