import React from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';

const TONE_MAP = {
  indigo: {
    iconBox: 'bg-[#20B8C5]/15 text-[#7CE5EE] border-[#20B8C5]/30',
    dot: 'bg-[#20B8C5]',
    bar: 'bg-[#20B8C5]',
    topAccent: 'from-[#20B8C5]/75 via-[#20B8C5]/20 to-transparent',
  },
  cyan: {
    iconBox: 'bg-[#20B8C5]/15 text-[#7CE5EE] border-[#20B8C5]/30',
    dot: 'bg-[#20B8C5]',
    bar: 'bg-[#20B8C5]',
    topAccent: 'from-[#20B8C5]/75 via-[#20B8C5]/20 to-transparent',
  },
  blue: {
    iconBox: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
    bar: 'bg-sky-400',
    topAccent: 'from-sky-400/70 via-sky-400/15 to-transparent',
  },
  emerald: {
    iconBox: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
    bar: 'bg-emerald-400',
    topAccent: 'from-emerald-400/70 via-emerald-400/15 to-transparent',
  },
  amber: {
    iconBox: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    bar: 'bg-amber-400',
    topAccent: 'from-amber-400/70 via-amber-400/15 to-transparent',
  },
  rose: {
    iconBox: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
    bar: 'bg-rose-400',
    topAccent: 'from-rose-400/70 via-rose-400/15 to-transparent',
  },
  slate: {
    iconBox: 'bg-white/[0.08] text-slate-200 border-white/15',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    topAccent: 'from-slate-400/50 via-slate-400/10 to-transparent',
  },
};

export const AdminStatCard = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'cyan',
  progress = null,
  badge = null,
}) => {
  const t = TONE_MAP[tone] || TONE_MAP.cyan;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#162038] to-[#121A2E] p-5 shadow-[0_2px_10px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${t.topAccent} opacity-75 group-hover:opacity-100 transition-opacity`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${t.dot}`} />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] leading-snug">
              {label}
            </p>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
            <p className="font-display text-3xl sm:text-[32px] leading-none font-bold tracking-tight text-white tabular-nums">
              {value}
            </p>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                {badge}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${t.iconBox}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {typeof progress === 'number' && !Number.isNaN(progress) && (
        <div className="mt-3.5 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${t.bar}`}
            style={{ width: `${Math.max(4, Math.min(100, Math.round(progress)))}%` }}
          />
        </div>
      )}

      {hint && (
        <p className="mt-2.5 text-xs text-[#94A3B8] leading-relaxed">{hint}</p>
      )}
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
    className={`rounded-2xl border border-white/[0.08] bg-[#141D33] shadow-[0_4px_16px_rgba(0,0,0,0.28)] overflow-hidden flex flex-col ${className}`}
  >
    {(title || description || actions) && (
      <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {title && (
            <h3 className="font-display text-sm sm:text-[15px] font-bold text-white tracking-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-xs text-[#94A3B8] mt-0.5 leading-snug">{description}</p>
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
      <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
        {title}
      </h2>
      {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

export const AdminStatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const map = {
    active: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    published: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    captured: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    processed: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    manual: { cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: 'bg-sky-400' },
    autopay: { cls: 'bg-[#20B8C5]/15 text-[#7CE5EE] border-[#20B8C5]/30', dot: 'bg-[#20B8C5]' },
    draft: { cls: 'bg-white/[0.07] text-slate-300 border-white/12', dot: 'bg-slate-400' },
    pending: { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400' },
    created: { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400' },
    authorized: { cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: 'bg-sky-400' },
    past_due: { cls: 'bg-orange-500/15 text-orange-300 border-orange-500/30', dot: 'bg-orange-400' },
    ignored: { cls: 'bg-white/[0.07] text-slate-300 border-white/12', dot: 'bg-slate-400' },
    cancelled: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30', dot: 'bg-rose-400' },
    failed: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30', dot: 'bg-rose-400' },
    expired: { cls: 'bg-white/[0.07] text-slate-300 border-white/12', dot: 'bg-slate-400' },
    refunded: { cls: 'bg-white/[0.08] text-slate-200 border-white/15', dot: 'bg-slate-300' },
  };
  const entry = map[s] || { cls: 'bg-white/[0.07] text-slate-300 border-white/12', dot: 'bg-slate-400' };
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
    live: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    test: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    synthetic: 'bg-white/[0.07] text-slate-300 border-white/12',
    unknown: 'bg-white/[0.07] text-slate-300 border-white/12',
  };
  const dots = {
    live: 'bg-emerald-400',
    test: 'bg-amber-400',
    synthetic: 'bg-slate-400',
    unknown: 'bg-slate-400',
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#94A3B8]">
      <div>
        Showing page <strong className="text-white">{pagination.page}</strong> of{' '}
        <strong className="text-white">{pagination.totalPages}</strong> ({pagination.total} total records)
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pagination.page <= 1 || loading}
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          className="h-8 px-3 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-1" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={pagination.page >= pagination.totalPages || loading}
          onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
          className="h-8 px-3 text-xs"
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
          className="rounded-2xl border border-white/[0.08] bg-[#141D33] p-5 space-y-3"
        >
          <div className="h-3 w-28 rounded bg-white/10 animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-20 rounded bg-white/15 animate-pulse motion-reduce:animate-none" />
          <div className="h-3 w-36 rounded bg-white/[0.06] animate-pulse motion-reduce:animate-none" />
        </div>
      ))}
    </div>
    <div className="rounded-2xl border border-white/[0.08] bg-[#141D33] p-6 space-y-3">
      <div className="h-4 w-44 rounded bg-white/10 animate-pulse motion-reduce:animate-none" />
      <div className="h-24 w-full rounded-xl bg-white/[0.05] animate-pulse motion-reduce:animate-none" />
      <p className="text-xs text-[#94A3B8] pt-1">{label}</p>
    </div>
  </div>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-200">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
        <AlertCircle className="h-4 w-4" />
      </div>
      <span className="font-medium leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <Button
        size="sm"
        variant="outline"
        onClick={onRetry}
        className="h-8 text-xs shrink-0"
      >
        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
        Retry
      </Button>
    )}
  </div>
);

export const AdminEmptyState = ({ icon: Icon = Inbox, title, description, action = null }) => (
  <div className="rounded-2xl border border-dashed border-white/15 bg-[#0F172A] p-10 text-center space-y-2.5">
    <div className="h-11 w-11 rounded-xl bg-[#141D33] border border-white/10 flex items-center justify-center mx-auto">
      <Icon className="h-5 w-5 text-[#94A3B8]" />
    </div>
    <p className="font-display text-sm font-bold text-white">{title}</p>
    {description && (
      <p className="text-xs text-[#94A3B8] max-w-md mx-auto leading-relaxed">{description}</p>
    )}
    {action && <div className="pt-2">{action}</div>}
  </div>
);
