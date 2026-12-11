import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { subscriptionService } from '../services/subscriptionService';
import { loadRazorpay } from '../utils/loadRazorpay';
import ProWelcomeOverlay from '../components/ProWelcomeOverlay';
import {
  hasCelebratedProActivation,
  markProActivationCelebrated,
  setPendingWebhookConfirmation,
} from '../utils/proCelebration';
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
  const [proWelcome, setProWelcome] = useState({
    open: false,
    planName: '',
    billingMethod: 'manual',
    validUntil: null,
  });

  const handleVerifiedActivation = (verifiedData, fallbackPlanName, fallbackMethod) => {
    const isVerifiedActive =
      Boolean(verifiedData?.isPro) && verifiedData?.status === 'active';

    if (!isVerifiedActive) {
      setPendingWebhookConfirmation({
        planName: verifiedData?.plan?.name || fallbackPlanName,
        billingMethod: verifiedData?.billingMethod || fallbackMethod,
      });
      setNoticeModal({
        open: true,
        title: 'Confirming Payment with Gateway',
        message:
          'Your payment authorization was received and is awaiting final webhook confirmation. Your Pro workspace will activate automatically once confirmation completes.',
        type: 'info',
      });
      fetchPricingData();
      return;
    }

    const celebrationKeyPayload = {
      subscriptionId: verifiedData.subscriptionId,
      paymentId: verifiedData.paymentId,
      currentPeriodEnd: verifiedData.currentPeriodEnd,
    };

    if (!hasCelebratedProActivation(celebrationKeyPayload)) {
      markProActivationCelebrated(celebrationKeyPayload);
      setProWelcome({
        open: true,
        planName: verifiedData?.plan?.name || fallbackPlanName,
        billingMethod: verifiedData?.billingMethod || fallbackMethod,
        validUntil: verifiedData?.currentPeriodEnd || null,
      });
    }
    fetchPricingData();
  };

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
              const verifiedData = await subscriptionService.verifyManualPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planCode: plan.code,
              });

              setProcessingPlan(null);
              handleVerifiedActivation(verifiedData, plan.name, 'manual');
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
            color: '#4F46E5',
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
              const verifiedData = await subscriptionService.verifyPayment({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_subscription_id: response.razorpay_subscription_id,
                razorpay_signature: response.razorpay_signature,
              });

              setProcessingPlan(null);
              handleVerifiedActivation(verifiedData, plan.name, 'autopay');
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
            color: '#4F46E5',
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
    <div className={`${isAuthenticated ? '' : 'min-h-screen bg-[#F8FAFC] py-12 px-4 sm:px-6 lg:px-8'}`}>
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Editorial Pricing Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 pt-2 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-[#4F46E5]">
            <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
            Simple, Transparent SaaS Pricing
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            Plans built for creators, teams, and growing workspaces
          </h1>
          <p className="text-[#64748B] text-sm sm:text-base leading-relaxed">
            Start with our generous Free Plan providing 5 lifetime custom forms, or upgrade to Pro for unlimited forms, custom branding presets, and priority support.
          </p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="max-w-2xl mx-auto p-4 bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-sm rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#EF4444]" />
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
              <div key={i} className="h-96 rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] p-8 animate-pulse space-y-4">
                <div className="h-6 w-24 bg-[#F1F5F9] rounded" />
                <div className="h-10 w-36 bg-[#F1F5F9] rounded" />
                <div className="h-4 w-full bg-[#F1F5F9]/60 rounded" />
                <div className="space-y-2 pt-6">
                  <div className="h-4 bg-[#F1F5F9]/60 rounded" />
                  <div className="h-4 bg-[#F1F5F9]/60 rounded" />
                  <div className="h-4 bg-[#F1F5F9]/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
            {/* 1. Free Plan Card */}
            <Card interaction="pricing" className="min-w-0 flex flex-col justify-between bg-white border-[#E2E8F0] rounded-2xl relative">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#0F172A]">Free</CardTitle>
                  {isCurrentPlan('free') && (
                    <Badge variant="secondary" className="font-bold text-xs">
                      Current Plan
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-[#64748B] mt-1">
                  Ideal for personal projects, testing, and getting started.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A]">₹0</span>
                    <span className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                      / Forever
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1 font-medium">
                    Includes 5 lifetime custom forms
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-[#E2E8F0] mb-4" />
                <ul className="space-y-3 text-xs text-[#0F172A]/90">
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span><strong>5 Lifetime Forms</strong> creation quota</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span><strong>AES-256-GCM Encryption</strong> on PAN &amp; Aadhaar fields</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>Unlimited respondent submissions</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>All 11 validated field types</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>Response management &amp; Excel (.xlsx) export</span>
                  </li>
                  <li className="flex items-start space-x-3 text-[#64748B]">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>Deleting forms does not restore quota</span>
                  </li>
                </ul>
              </CardContent>

              <CardFooter className="p-8 pt-0">
                {isAuthenticated ? (
                  <Button
                    variant="outline"
                    className="w-full min-w-0 h-auto min-h-[2.75rem] py-2.5 px-4 whitespace-normal text-center leading-snug rounded-[11px] font-semibold"
                    disabled={isCurrentPlan('free')}
                    onClick={() => navigate('/dashboard')}
                  >
                    {isCurrentPlan('free') ? 'Active Free Plan' : 'Go to Dashboard'}
                  </Button>
                ) : (
                  <Link to="/register" className="w-full">
                    <Button variant="outline" className="w-full min-w-0 h-auto min-h-[2.75rem] py-2.5 px-4 whitespace-normal text-center leading-snug rounded-[11px] font-semibold">
                      Get Started Free
                    </Button>
                  </Link>
                )}
              </CardFooter>
            </Card>

            {/* 2. Pro Monthly Card */}
            <Card interaction="pricing" className="min-w-0 flex flex-col justify-between bg-white border-[#E2E8F0] border-t-2 border-t-[#4F46E5] rounded-2xl relative">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#0F172A]">Pro Monthly</CardTitle>
                  {isCurrentPlan('pro_monthly') ? (
                    <Badge variant="success" className="font-bold text-xs">
                      Current Plan
                    </Badge>
                  ) : (
                    <Badge variant="brand" className="font-semibold text-xs">
                      Flexible
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-[#64748B] mt-1">
                  For active creators requiring unlimited forms and flexible billing.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A]">₹299</span>
                    <span className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                      / Month
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1 font-medium">
                    Available as one-time payment or auto-renewing AutoPay
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-[#E2E8F0] mb-4" />
                <ul className="space-y-3 text-xs text-[#0F172A]/90">
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Unlimited Custom Forms</strong> — Zero creation caps</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Unlimited Responses</strong> &amp; Excel (.xlsx) export</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>AES-256-GCM Encryption</strong> on sensitive data</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span><strong>Premium Themes</strong> &amp; custom color palettes</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <Check className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span>Priority email support</span>
                  </li>
                </ul>

                {/* Explicit Dual Billing Choice */}
                <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Select Billing Choice (Required)
                  </p>
                  <div className="rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden bg-[#F8FAFC]">
                    <label
                      onClick={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'manual' }))}
                      className={`block p-2.5 text-left cursor-pointer transition-colors duration-micro ${
                        billingMethods.pro_monthly === 'manual'
                          ? 'bg-[#4F46E5]/12'
                          : 'hover:bg-[#F1F5F9]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="billing_pro_monthly"
                            checked={billingMethods.pro_monthly === 'manual'}
                            onChange={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'manual' }))}
                            className="accent-[#4F46E5] h-3.5 w-3.5"
                          />
                          <span className="text-xs font-semibold text-[#0F172A]">Manual Payment</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold">
                          One-Time
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1 pl-5 leading-snug">
                        One-time payment. <strong className="text-[#0F172A]">No automatic recurring bank debit.</strong> Renew manually after 30 days.
                      </p>
                    </label>

                    <label
                      onClick={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'autopay' }))}
                      className={`block p-2.5 text-left cursor-pointer transition-colors duration-micro ${
                        billingMethods.pro_monthly === 'autopay'
                          ? 'bg-[#4F46E5]/12'
                          : 'hover:bg-[#F1F5F9]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="billing_pro_monthly"
                            checked={billingMethods.pro_monthly === 'autopay'}
                            onChange={() => setBillingMethods((prev) => ({ ...prev, pro_monthly: 'autopay' }))}
                            className="accent-[#4F46E5] h-3.5 w-3.5"
                          />
                          <span className="text-xs font-semibold text-[#0F172A]">AutoPay Mandate</span>
                        </div>
                        <Badge variant="cyan" className="text-[10px] px-1.5 py-0 font-semibold">
                          Recurring
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1 pl-5 leading-snug">
                        Recurring ₹299/month after mandate approval (pending Razorpay Subscriptions merchant activation).
                      </p>
                    </label>
                  </div>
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
                  className="w-full min-w-0 h-auto min-h-[2.75rem] py-2.5 px-4 whitespace-normal text-center leading-snug rounded-[11px] font-semibold"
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
            <Card interaction="pricing" className="min-w-0 flex flex-col justify-between bg-white border-2 border-[#4F46E5] rounded-2xl shadow-[0_16px_44px_rgba(79,70,229,0.12)] relative overflow-hidden">
              {/* Highlight ribbon */}
              <div className="bg-[#F1F5F9] border-b border-[#E2E8F0] text-[#0F172A] text-[11px] font-bold uppercase tracking-wider text-center py-2.5 px-4 flex items-center justify-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                <span>Most Popular · Save 16% (2 Months Free)</span>
              </div>

              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-[#0F172A] flex items-center">
                    Pro Yearly
                  </CardTitle>
                  {isCurrentPlan('pro_yearly') ? (
                    <Badge variant="success" className="font-bold text-xs">
                      Current Plan
                    </Badge>
                  ) : (
                    <Badge variant="cyan" className="font-bold text-xs">
                      Best Value
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-[#64748B] mt-1">
                  Maximum savings for power creators and professional organizations.
                </CardDescription>

                <div className="pt-6 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A]">₹2,999</span>
                    <span className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                      / Year
                    </span>
                  </div>
                  <p className="text-[11px] text-[#10B981] mt-1 font-bold flex items-center">
                    <Zap className="h-3 w-3 mr-1" />
                    Equivalent to ₹250/mo (Save ₹589 annually)
                  </p>
                </div>
              </CardHeader>

              <CardContent className="p-8 pt-2 space-y-4">
                <div className="h-px w-full bg-[#E2E8F0] mb-4" />
                <ul className="space-y-3 text-xs text-[#0F172A]/90">
                  <li className="flex items-start space-x-3 font-semibold text-[#0F172A]">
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
                    <span>Priority email support &amp; early feature access</span>
                  </li>
                </ul>

                {/* Explicit Dual Billing Choice */}
                <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Select Billing Choice (Required)
                  </p>
                  <div className="rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden bg-[#F8FAFC]">
                    <label
                      onClick={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'manual' }))}
                      className={`block p-2.5 text-left cursor-pointer transition-colors duration-micro ${
                        billingMethods.pro_yearly === 'manual'
                          ? 'bg-[#4F46E5]/12'
                          : 'hover:bg-[#F1F5F9]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="billing_pro_yearly"
                            checked={billingMethods.pro_yearly === 'manual'}
                            onChange={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'manual' }))}
                            className="accent-[#4F46E5] h-3.5 w-3.5"
                          />
                          <span className="text-xs font-semibold text-[#0F172A]">Manual Payment</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold">
                          One-Time
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1 pl-5 leading-snug">
                        One-time payment of ₹2,999. <strong className="text-[#0F172A]">No automatic recurring bank debit.</strong> Renew manually after 1 year.
                      </p>
                    </label>

                    <label
                      onClick={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'autopay' }))}
                      className={`block p-2.5 text-left cursor-pointer transition-colors duration-micro ${
                        billingMethods.pro_yearly === 'autopay'
                          ? 'bg-[#4F46E5]/12'
                          : 'hover:bg-[#F1F5F9]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="billing_pro_yearly"
                            checked={billingMethods.pro_yearly === 'autopay'}
                            onChange={() => setBillingMethods((prev) => ({ ...prev, pro_yearly: 'autopay' }))}
                            className="accent-[#4F46E5] h-3.5 w-3.5"
                          />
                          <span className="text-xs font-semibold text-[#0F172A]">AutoPay Mandate</span>
                        </div>
                        <Badge variant="cyan" className="text-[10px] px-1.5 py-0 font-semibold">
                          Recurring
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1 pl-5 leading-snug">
                        Annual recurring ₹2,999/year after mandate approval (pending Razorpay Subscriptions merchant activation).
                      </p>
                    </label>
                  </div>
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
                  className="w-full min-w-0 h-auto min-h-[2.75rem] py-2.5 px-4 whitespace-normal text-center leading-snug rounded-[11px] font-semibold"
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
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">Compare Plans &amp; Features</h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Detailed breakdown of allowances and capabilities across all subscription tiers.
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9]">
                    <th className="py-4 px-6 font-bold text-[#0F172A] w-2/5">Feature</th>
                    <th className="py-4 px-6 font-bold text-[#64748B] text-center w-1/5">Free</th>
                    <th className="py-4 px-6 font-bold text-[#0284C7] text-center w-1/5">Pro Monthly</th>
                    <th className="py-4 px-6 font-bold text-[#4F46E5] text-center w-1/5">Pro Yearly</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#0F172A]/90">
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Lifetime Form Creations</td>
                    <td className="py-4 px-6 text-center text-[#64748B] font-medium">5 Forms Total</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Unlimited</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Deleting Forms Policy</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">Does not restore quota</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">N/A (Unlimited)</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">N/A (Unlimited)</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Field-Level Data Encryption</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">AES-256-GCM Included</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">AES-256-GCM Included</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">AES-256-GCM Included</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Respondent Submissions</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">Unlimited</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Unlimited</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Export Responses (Excel / .xlsx)</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Theme Styling &amp; Presets</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">Standard Presets</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Full Presets &amp; Themes</td>
                    <td className="py-4 px-6 text-center text-[#10B981] font-bold">Full Presets &amp; Themes</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Customer Support</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">Standard</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90 font-semibold">Priority Email</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90 font-semibold">Priority Email</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-semibold text-[#0F172A]">Billing Cycle</td>
                    <td className="py-4 px-6 text-center text-[#64748B]">None (Free)</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">Monthly Recurring</td>
                    <td className="py-4 px-6 text-center text-[#0F172A]/90">Yearly Recurring</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Security & FAQ Section */}
        <div className="max-w-4xl mx-auto pt-8 border-t border-[#E2E8F0]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0]">
              <div className="h-10 w-10 mx-auto rounded-xl bg-[#4F46E5]/15 text-[#4F46E5] border border-[#4F46E5]/30 flex items-center justify-center mb-2.5">
                <Shield className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-[#0F172A]">Enterprise Security</h4>
              <p className="text-[11px] text-[#64748B] mt-1">
                AES-256-GCM authenticated encryption protects PAN and Aadhaar records in your database.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0]">
              <div className="h-10 w-10 mx-auto rounded-xl bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 flex items-center justify-center mb-2.5">
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-[#0F172A]">Secure Payments</h4>
              <p className="text-[11px] text-[#64748B] mt-1">
                Processed via Razorpay with encrypted payment signatures and instant webhook synchronization.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0]">
              <div className="h-10 w-10 mx-auto rounded-xl bg-[#0284C7]/15 text-[#0284C7] border border-[#0284C7]/30 flex items-center justify-center mb-2.5">
                <Calendar className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-[#0F172A]">Cancel Anytime</h4>
              <p className="text-[11px] text-[#64748B] mt-1">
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
                  ? 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30'
                  : noticeModal.type === 'error'
                  ? 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30'
                  : 'bg-[#0284C7]/15 text-[#0284C7] border border-[#0284C7]/30'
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
            <DialogTitle className="text-lg font-bold text-[#0F172A]">
              {noticeModal.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B] leading-relaxed mt-2">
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

      {/* Premium Pro Welcome Celebration Overlay */}
      <ProWelcomeOverlay
        open={proWelcome.open}
        firstName={user?.name ? user.name.trim().split(/\s+/)[0] : ''}
        planName={proWelcome.planName}
        billingMethod={proWelcome.billingMethod}
        validUntil={proWelcome.validUntil}
        onClose={() => setProWelcome((prev) => ({ ...prev, open: false }))}
        onExplore={() => {
          setProWelcome((prev) => ({ ...prev, open: false }));
          navigate('/dashboard', { state: { proActivated: true } });
        }}
      />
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
