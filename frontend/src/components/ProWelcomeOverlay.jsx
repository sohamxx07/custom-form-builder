import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Check,
  Infinity as InfinityIcon,
  Zap,
  Palette,
  Headphones,
  ArrowRight,
  X,
  ShieldCheck,
  Calendar,
  CreditCard,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { formatSubscriptionValidity } from '@/utils/proCelebration';

const BENEFIT_ITEMS = [
  {
    label: 'Unlimited Form Creations',
    sub: 'No lifetime quota limits',
    icon: InfinityIcon,
    tone: 'text-[#D97757] bg-[#F8E9E2]',
  },
  {
    label: 'Unlimited Responses',
    sub: 'Scale submissions freely',
    icon: Zap,
    tone: 'text-[#4D766B] bg-[#E8F0EB]',
  },
  {
    label: 'Custom Branding & Presets',
    sub: 'Full theme palette control',
    icon: Palette,
    tone: 'text-[#B98137] bg-[#B98137]/15',
  },
  {
    label: 'Priority Support',
    sub: 'Fast creator assistance',
    icon: Headphones,
    tone: 'text-[#368467] bg-[#E8F0EB]',
  },
];

const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
};

const ProWelcomeOverlay = ({
  open,
  onClose,
  onExplore,
  firstName,
  planName = 'CloudForms Pro',
  billingMethod = 'manual',
  validUntil,
}) => {
  const canvasRef = useRef(null);
  const ctaRef = useRef(null);
  const [entered, setEntered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }

    const frame = requestAnimationFrame(() => {
      setEntered(true);
      if (ctaRef.current) {
        ctaRef.current.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  // Refined particle & champagne-spark celebration canvas (skipped under prefers-reduced-motion)
  useEffect(() => {
    if (!open || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#D97757', '#4D766B', '#368467', '#B98137', '#C76546'];
    const particles = Array.from({ length: 56 }, (_, idx) => {
      const fromTop = idx < 34;
      return {
        x: Math.random() * window.innerWidth,
        y: fromTop ? -20 - Math.random() * 240 : Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.75,
        vy: fromTop ? 0.8 + Math.random() * 1.45 : -(0.18 + Math.random() * 0.35),
        size: fromTop ? 2.5 + Math.random() * 3.5 : 1.2 + Math.random() * 2.2,
        alpha: 0.35 + Math.random() * 0.55,
        color: palette[idx % palette.length],
        phase: Math.random() * Math.PI * 2,
        isRibbon: fromTop && idx % 3 === 0,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
      };
    });

    let tick = 0;
    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick + p.phase) * 0.25;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (p.vy > 0 && p.y > window.innerHeight + 24) {
          p.y = -20;
          p.x = Math.random() * window.innerWidth;
        } else if (p.vy < 0 && p.y < -20) {
          p.y = window.innerHeight + 20;
          p.x = Math.random() * window.innerWidth;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha * (0.75 + 0.25 * Math.sin(tick * 2 + p.phase));
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        if (p.isRibbon) {
          ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [open, reducedMotion]);

  if (!open) return null;

  const billingLabel =
    billingMethod === 'autopay'
      ? 'AutoPay Mandate (Recurring)'
      : 'Manual Payment (One-Time)';
  const formattedValidity = formatSubscriptionValidity(validUntil);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-[#080E1E]/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-welcome-title"
      aria-describedby="pro-welcome-subtitle"
    >
      {/* Subtle Ambient Particle Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 w-full h-full"
        />
      )}

      {/* Main Pro Celebration Card */}
      <div
        className={`relative w-full max-w-xl rounded-3xl border border-[#E7E3DA] bg-gradient-to-b from-white via-[#F7F5F0] to-[#F1EFE9] text-[#292720] shadow-2xl overflow-hidden my-auto ${
          reducedMotion
            ? ''
            : `transition-all duration-500 ease-out ${
                entered ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'
              }`
        }`}
      >
        {/* Ambient Radial Lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[420px] h-[240px] rounded-full blur-3xl opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(217,119,87,0.32) 0%, rgba(77,118,107,0.18) 50%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-0 w-64 h-64 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #B98137 0%, transparent 70%)' }}
        />

        {/* Accessible Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Pro welcome overlay"
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-[#F1EFE9] hover:bg-[#E7E3DA] text-[#68665F] hover:text-[#292720] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative px-6 pt-8 pb-7 sm:px-9 sm:pt-9 sm:pb-8 space-y-6">
          {/* Top Celebration Header */}
          <div className="text-center space-y-3">
            {/* Animated Verified Ring */}
            <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
              {!reducedMotion && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#368467]/20 animate-ping"
                  style={{ animationDuration: '2.4s' }}
                />
              )}
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#368467] to-[#4D766B] p-[1px] shadow-lg shadow-[#368467]/20">
                <div className="w-full h-full rounded-[15px] bg-white flex items-center justify-center">
                  <Check className="w-7 h-7 text-[#368467] stroke-[2.5]" />
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#368467]/25 bg-[#E8F0EB] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#368467]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Payment Verified
            </div>

            <div className="space-y-1.5">
              {firstName && (
                <p className="text-xs font-medium text-[#D97757]">
                  Congratulations, {firstName}
                </p>
              )}
              <h2
                id="pro-welcome-title"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#292720]"
              >
                Welcome to CloudForms Pro!
              </h2>
              <p
                id="pro-welcome-subtitle"
                className="text-sm sm:text-base text-[#4D766B] font-medium"
              >
                You&apos;ve unlocked more possibilities.
              </p>
            </div>
          </div>

          {/* Visually Attractive Pro Membership Card */}
          <div className="rounded-2xl border border-[#E7E3DA] bg-white p-4 sm:p-5 space-y-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E7E3DA]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D97757] to-[#C76546] flex items-center justify-center shadow-sm">
                  <Crown className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#292720]">
                      {planName}
                    </span>
                    <span className="rounded-full bg-[#F8E9E2] border border-[#D97757]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B85637]">
                      Pro Member
                    </span>
                  </div>
                  {firstName && (
                    <p className="text-[11px] text-[#68665F]">
                      Workspace Owner: <span className="text-[#292720] font-medium">{firstName}</span>
                    </p>
                  )}
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#368467]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#368467]" />
                Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] px-3 py-2.5">
                <CreditCard className="w-4 h-4 text-[#D97757] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-[#68665F] block">
                    Billing Method
                  </span>
                  <span className="font-semibold text-[#292720] truncate block">{billingLabel}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] px-3 py-2.5">
                <Calendar className="w-4 h-4 text-[#4D766B] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-[#68665F] block">
                    Valid Until
                  </span>
                  <span className="font-mono font-semibold text-[#292720] truncate block">
                    {formattedValidity}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Unlocked Pro Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {BENEFIT_ITEMS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.label}
                  className="flex items-center gap-3 rounded-xl border border-[#E7E3DA] bg-white px-3.5 py-2.5"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${benefit.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#292720] truncate">{benefit.label}</p>
                    <p className="text-[11px] text-[#68665F] truncate">{benefit.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary CTA */}
          <div className="pt-1 space-y-2.5 text-center">
            <Button
              ref={ctaRef}
              type="button"
              onClick={onExplore}
              className="w-full h-12 rounded-xl bg-[#D97757] hover:bg-[#C76546] text-white font-bold text-sm shadow-lg shadow-[#D97757]/20 transition-all duration-micro"
            >
              <Sparkles className="w-4 h-4 mr-2 text-white" />
              <span>Explore Your Pro Workspace</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <p className="text-[11px] text-[#68665F]">
              Your CloudForms Pro workspace is ready across all forms and exports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProWelcomeOverlay;
