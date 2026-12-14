import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const AdminAnimatedValue = ({
  value = 0,
  formattedFallback = null,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 650,
  delay = 0,
}) => {
  const numericTarget = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [displayValue, setDisplayValue] = useState(numericTarget ?? 0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (numericTarget === null) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || hasAnimatedRef.current) {
      setDisplayValue(numericTarget);
      hasAnimatedRef.current = true;
      return undefined;
    }

    let rafId = null;
    let timeoutId = null;

    const startAnimation = () => {
      const startTime = performance.now();
      const step = (now) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // cubic-bezier(0.22, 1, 0.36, 1)-like easeOutQuart
        const eased = 1 - Math.pow(1 - t, 4);
        const current = numericTarget * eased;
        setDisplayValue(current);
        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplayValue(numericTarget);
          hasAnimatedRef.current = true;
        }
      };
      rafId = requestAnimationFrame(step);
    };

    if (delay > 0) {
      timeoutId = setTimeout(startAnimation, delay);
    } else {
      startAnimation();
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [numericTarget, duration, delay]);

  if (numericTarget === null) {
    return <>{formattedFallback ?? '—'}</>;
  }

  const formatted =
    decimals > 0
      ? displayValue.toLocaleString('en-IN', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(displayValue).toLocaleString('en-IN');

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
};

const TONE_MAP = {
  indigo: {
    iconBox: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
    bar: 'bg-[#4F46E5]',
  },
  cyan: {
    iconBox: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]',
    bar: 'bg-[#0284C7]',
  },
  blue: {
    iconBox: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
    bar: 'bg-[#4F46E5]',
  },
  emerald: {
    iconBox: 'bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0]',
    bar: 'bg-[#10B981]',
  },
  amber: {
    iconBox: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    bar: 'bg-[#F59E0B]',
  },
  rose: {
    iconBox: 'bg-[#FEF2F2] text-[#EF4444] border-[#FECACA]',
    bar: 'bg-[#EF4444]',
  },
  slate: {
    iconBox: 'bg-[#F1F5F9] text-[#0F172A] border-[#CBD5E1]',
    bar: 'bg-[#64748B]',
  },
};

export const AdminPageHeader = ({
  badge = null,
  title,
  description = null,
  scopeNotice = null,
  actions = null,
}) => (
  <header className="pb-4 border-b border-[#CBD5E1]/80 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
    <div className="min-w-0 space-y-1">
      {(badge || scopeNotice) && (
        <div className="flex items-center gap-2 flex-wrap">
          {badge && (
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#4F46E5]">
              {badge}
            </span>
          )}
          {scopeNotice}
        </div>
      )}
      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>
    )}
  </header>
);

export const AdminFilterToolbar = ({
  searchValue = '',
  onSearchChange = null,
  searchPlaceholder = 'Search records...',
  children = null,
  onReset = null,
  hasActiveFilters = false,
}) => (
  <div className="rounded-2xl border border-[#CBD5E1] bg-white p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
    {onSearchChange && (
      <div className="relative w-full lg:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B]/75 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-colors duration-200"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    )}

    <div className="flex items-center flex-wrap gap-2">
      {children}
      {hasActiveFilters && onReset && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="h-9 px-3 text-xs text-[#64748B] hover:text-[#0F172A]"
        >
          Reset
        </Button>
      )}
    </div>
  </div>
);

export const AdminStatCard = ({
  label,
  value,
  numericValue = null,
  prefix = '',
  suffix = '',
  decimals = 0,
  staggerIndex = 0,
  hint,
  icon: Icon,
  tone = 'blue',
  progress = null,
  badge = null,
}) => {
  const t = TONE_MAP[tone] || TONE_MAP.blue;

  return (
    <div
      className="group cf-card-admin cf-enter rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between"
      style={staggerIndex > 0 ? { animationDelay: `${staggerIndex * 60}ms` } : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] leading-snug">
            {label}
          </p>
          <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
            <p className="font-display text-3xl leading-none font-bold tracking-tight text-[#0F172A] tabular-nums">
              {typeof numericValue === 'number' && Number.isFinite(numericValue) ? (
                <AdminAnimatedValue
                  value={numericValue}
                  formattedFallback={value}
                  prefix={prefix}
                  suffix={suffix}
                  decimals={decimals}
                  delay={staggerIndex * 70}
                />
              ) : (
                value
              )}
            </p>
            {badge && (
              <span className="text-[11px] font-mono font-semibold text-[#4F46E5]">
                {badge}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${t.iconBox}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <div>
        {typeof progress === 'number' && !Number.isNaN(progress) && (
          <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${t.bar}`}
              style={{ width: `${Math.max(4, Math.min(100, Math.round(progress)))}%` }}
            />
          </div>
        )}

        {hint && (
          <p className="mt-2.5 text-xs text-[#64748B] leading-relaxed">{hint}</p>
        )}
      </div>
    </div>
  );
};

export const AdminPanel = ({
  title,
  description,
  actions = null,
  children,
  className = '',
  contentClassName = 'p-5',
}) => (
  <section
    className={`rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col ${className}`}
  >
    {(title || description || actions) && (
      <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {title && (
            <h3 className="font-display text-sm sm:text-[15px] font-semibold text-[#0F172A] tracking-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-xs text-[#64748B] mt-0.5 leading-snug">{description}</p>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    )}
    <div className={`flex-1 ${contentClassName}`}>{children}</div>
  </section>
);

export const AdminSectionHeader = ({ title, subtitle, right = null }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
    <div>
      <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#0F172A]">
        {title}
      </h2>
      {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

export const AdminStatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const map = {
    active: { cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]', dot: 'bg-[#10B981]' },
    published: { cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]', dot: 'bg-[#10B981]' },
    captured: { cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]', dot: 'bg-[#10B981]' },
    processed: { cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]', dot: 'bg-[#10B981]' },
    manual: { cls: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]', dot: 'bg-[#4F46E5]' },
    autopay: { cls: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]', dot: 'bg-[#0284C7]' },
    draft: { cls: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]', dot: 'bg-[#64748B]' },
    pending: { cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#F59E0B]' },
    created: { cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#F59E0B]' },
    authorized: { cls: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]', dot: 'bg-[#4F46E5]' },
    past_due: { cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#F59E0B]' },
    ignored: { cls: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]', dot: 'bg-[#64748B]' },
    cancelled: { cls: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#EF4444]' },
    failed: { cls: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#EF4444]' },
    expired: { cls: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]', dot: 'bg-[#64748B]' },
    refunded: { cls: 'bg-[#F1F5F9] text-[#0F172A] border-[#CBD5E1]', dot: 'bg-[#64748B]' },
  };
  const entry = map[s] || { cls: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]', dot: 'bg-[#64748B]' };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${entry.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${entry.dot}`} />
      <span>{String(status || '').replace(/_/g, ' ')}</span>
    </span>
  );
};

export const AdminEnvironmentBadge = ({ gatewayMode }) => {
  const mode = String(gatewayMode || 'unknown').toLowerCase();
  const styles = {
    live: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    test: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    synthetic: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]',
    unknown: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]',
  };
  const dots = {
    live: 'bg-[#10B981]',
    test: 'bg-[#F59E0B]',
    synthetic: 'bg-[#64748B]',
    unknown: 'bg-[#64748B]',
  };
  const labels = {
    live: 'Live',
    test: 'Test Mode',
    synthetic: 'Synthetic',
    unknown: 'Unclassified',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
        styles[mode] || styles.unknown
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dots[mode] || dots.unknown}`} />
      <span>{labels[mode] || 'Unclassified'}</span>
    </span>
  );
};

export const AdminPagination = ({ pagination, onPageChange, loading = false }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#64748B]">
      <div>
        Showing page <strong className="text-[#0F172A] font-mono">{pagination.page}</strong> of{' '}
        <strong className="text-[#0F172A] font-mono">{pagination.totalPages}</strong> (
        <span className="font-mono">{pagination.total}</span> total records)
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pagination.page <= 1 || loading}
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          className="h-8 px-3 text-xs border-[#CBD5E1]"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-1" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={pagination.page >= pagination.totalPages || loading}
          onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
          className="h-8 px-3 text-xs border-[#CBD5E1]"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
};

export const AdminLoadingState = ({ label = 'Loading administrator data...' }) => (
  <div className="space-y-5" role="status" aria-live="polite" aria-label={label}>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-3"
        >
          <div className="h-3 w-28 rounded cf-shimmer" />
          <div className="h-8 w-20 rounded cf-shimmer" />
          <div className="h-3 w-36 rounded cf-shimmer" />
        </div>
      ))}
    </div>
    <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-3">
      <div className="h-4 w-44 rounded cf-shimmer" />
      <div className="h-24 w-full rounded-xl cf-shimmer border border-[#E2E8F0]" />
      <p className="text-xs text-[#64748B] pt-1">{label}</p>
    </div>
  </div>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0F172A]">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-lg bg-[#EF4444]/15 text-[#EF4444] border border-[#FECACA] flex items-center justify-center shrink-0">
        <AlertCircle className="h-4 w-4" />
      </div>
      <span className="font-medium leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <Button
        size="sm"
        variant="outline"
        onClick={onRetry}
        className="h-8 text-xs shrink-0 border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2]"
      >
        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
        Retry
      </Button>
    )}
  </div>
);

export const AdminEmptyState = ({ icon: Icon = Inbox, title, description, action = null }) => (
  <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center space-y-2.5">
    <div className="h-11 w-11 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] flex items-center justify-center mx-auto">
      <Icon className="h-5 w-5 text-[#64748B]" />
    </div>
    <p className="font-display text-sm font-semibold text-[#0F172A]">{title}</p>
    {description && (
      <p className="text-xs text-[#64748B] max-w-md mx-auto leading-relaxed">{description}</p>
    )}
    {action && <div className="pt-2">{action}</div>}
  </div>
);

export const AdminDetailPanel = ({
  open,
  onClose,
  title,
  subtitle = null,
  badge = null,
  children,
  footer = null,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail inspector'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-white border-l border-[#CBD5E1] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            {badge && <div>{badge}</div>}
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#0F172A] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#64748B] truncate">{subtitle}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 shrink-0"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
