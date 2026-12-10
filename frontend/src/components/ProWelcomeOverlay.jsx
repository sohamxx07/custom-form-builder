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
    tone: 'text-[#A5A0FF] bg-[#635BDB]/20',
  },
  {
    label: 'Unlimited Responses',
    sub: 'Scale submissions freely',
    icon: Zap,
    tone: 'text-[#20B8C5] bg-[#20B8C5]/15',
  },
  {
    label: 'Custom Branding & Presets',
    sub: 'Full theme palette control',
    icon: Palette,
    tone: 'text-[#F6D365] bg-amber-400/15',
  },
  {
    label: 'Priority Support',
    sub: 'Fast creator assistance',
    icon: Headphones,
    tone: 'text-emerald-300 bg-emerald-400/15',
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

    const palette = ['#F6D365', '#A5A0FF', '#20B8C5', '#FFFFFF', '#635BDB'];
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
        className={`relative w-full max-w-xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#131F3C] via-[#101A34] to-[#0B1326] text-white shadow-2xl overflow-hidden my-auto ${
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
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[420px] h-[240px] rounded-full blur-3xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(99,91,219,0.7) 0%, rgba(32,184,197,0.35) 50%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-0 w-64 h-64 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #F6D365 0%, transparent 70%)' }}
        />

        {/* Accessible Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Pro welcome overlay"
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]"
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
                  className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping"
                  style={{ animationDuration: '2.4s' }}
                />
              )}
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-[#20B8C5] p-[1px] shadow-lg shadow-emerald-500/25">
                <div className="w-full h-full rounded-[15px] bg-[#0F1B33] flex items-center justify-center">
                  <Check className="w-7 h-7 text-emerald-400 stroke-[2.5]" />
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              Payment Verified
            </div>

            <div className="space-y-1.5">
              {firstName && (
                <p className="text-xs font-medium text-[#7CE5EE]">
                  Congratulations, {firstName}
                </p>
              )}
              <h2
                id="pro-welcome-title"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              >
                Welcome to CloudForms Pro!
              </h2>
              <p
                id="pro-welcome-subtitle"
                className="text-sm sm:text-base text-[#A5A0FF] font-medium"
              >
                You&apos;ve unlocked more possibilities.
              </p>
            </div>
          </div>

          {/* Visually Attractive Pro Membership Card */}
          <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-transparent p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#635BDB] to-[#20B8C5] flex items-center justify-center shadow-sm">
                  <Crown className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">
                      {planName}
                    </span>
                    <span className="rounded-full bg-[#F6D365]/20 border border-[#F6D365]/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F6D365]">
                      Pro Member
                    </span>
                  </div>
                  {firstName && (
                    <p className="text-[11px] text-slate-300">
                      Workspace Owner: <span className="text-white font-medium">{firstName}</span>
                    </p>
                  )}
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                <CreditCard className="w-4 h-4 text-[#20B8C5] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Billing Method
                  </span>
                  <span className="font-semibold text-white truncate block">{billingLabel}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                <Calendar className="w-4 h-4 text-[#A5A0FF] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Valid Until
                  </span>
                  <span className="font-mono font-semibold text-white truncate block">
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
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${benefit.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{benefit.label}</p>
                    <p className="text-[11px] text-slate-400 truncate">{benefit.sub}</p>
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
              className="w-full h-12 rounded-xl bg-white hover:bg-slate-100 text-[#14213D] font-bold text-sm shadow-lg shadow-black/25 transition-all"
            >
              <Sparkles className="w-4 h-4 mr-2 text-[#635BDB]" />
              <span>Explore Your Pro Workspace</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <p className="text-[11px] text-slate-400">
              Your CloudForms Pro workspace is ready across all forms and exports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProWelcomeOverlay;
