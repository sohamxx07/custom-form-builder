import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const TONE_MAP = {
  indigo: {
    iconBox: 'bg-[#6D9EFF]/12 text-[#6D9EFF] border-[#6D9EFF]/25',
    dot: 'bg-[#6D9EFF]',
    bar: 'bg-[#6D9EFF]',
    topAccent: 'from-[#6D9EFF]/70 via-[#6D9EFF]/20 to-transparent',
  },
  cyan: {
    iconBox: 'bg-[#45CDBB]/12 text-[#45CDBB] border-[#45CDBB]/25',
    dot: 'bg-[#45CDBB]',
    bar: 'bg-[#45CDBB]',
    topAccent: 'from-[#45CDBB]/75 via-[#45CDBB]/20 to-transparent',
  },
  blue: {
    iconBox: 'bg-[#6D9EFF]/12 text-[#6D9EFF] border-[#6D9EFF]/25',
    dot: 'bg-[#6D9EFF]',
    bar: 'bg-[#6D9EFF]',
    topAccent: 'from-[#6D9EFF]/75 via-[#6D9EFF]/20 to-transparent',
  },
  emerald: {
    iconBox: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/25',
    dot: 'bg-[#35C98A]',
    bar: 'bg-[#35C98A]',
    topAccent: 'from-[#35C98A]/75 via-[#35C98A]/20 to-transparent',
  },
  amber: {
    iconBox: 'bg-[#E9B45B]/12 text-[#E9B45B] border-[#E9B45B]/25',
    dot: 'bg-[#E9B45B]',
    bar: 'bg-[#E9B45B]',
    topAccent: 'from-[#E9B45B]/75 via-[#E9B45B]/20 to-transparent',
  },
  rose: {
    iconBox: 'bg-[#EF747B]/12 text-[#EF747B] border-[#EF747B]/25',
    dot: 'bg-[#EF747B]',
    bar: 'bg-[#EF747B]',
    topAccent: 'from-[#EF747B]/75 via-[#EF747B]/20 to-transparent',
  },
  slate: {
    iconBox: 'bg-[#1B293B] text-[#F4F7FB] border-[#29374A]',
    dot: 'bg-[#9AA9BC]',
    bar: 'bg-[#9AA9BC]',
    topAccent: 'from-[#9AA9BC]/50 via-[#9AA9BC]/10 to-transparent',
  },
};

export const AdminPageHeader = ({
  badge = null,
  title,
  description = null,
  scopeNotice = null,
  actions = null,
}) => (
  <header className="rounded-xl border border-[#29374A] bg-gradient-to-br from-[#151F30] via-[#101A2B] to-[#0B1220] px-5 py-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        {badge && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6D9EFF]/12 border border-[#6D9EFF]/25 text-[11px] font-semibold text-[#6D9EFF]">
            {badge}
          </span>
        )}
        {scopeNotice}
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F4F7FB] leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-[#9AA9BC] leading-relaxed max-w-2xl">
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
  <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
    {onSearchChange && (
      <div className="relative w-full lg:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9AA9BC] pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#29374A] bg-[#0B1220] text-xs sm:text-sm text-[#F4F7FB] placeholder:text-[#9AA9BC]/70 focus:outline-none focus:border-[#6D9EFF] focus:ring-2 focus:ring-[#6D9EFF]/20 transition-colors duration-micro"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9AA9BC] hover:text-[#F4F7FB] cursor-pointer"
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
          className="h-9 px-3 text-xs text-[#9AA9BC] hover:text-[#F4F7FB]"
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
  hint,
  icon: Icon,
  tone = 'blue',
  progress = null,
  badge = null,
}) => {
  const t = TONE_MAP[tone] || TONE_MAP.blue;

  return (
    <div className="group relative overflow-hidden rounded-xl border border-[#29374A] bg-[#151F30] p-5 transition-colors duration-micro hover:border-[#3A4D66]">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${t.topAccent} opacity-80 group-hover:opacity-100 transition-opacity duration-micro`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${t.dot}`} />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA9BC] leading-snug">
              {label}
            </p>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
            <p className="font-display text-3xl sm:text-[32px] leading-none font-bold tracking-tight text-[#F4F7FB] tabular-nums">
              {value}
            </p>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-[#1B293B] border border-[#29374A] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#F4F7FB]">
                {badge}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-micro group-hover:scale-105 ${t.iconBox}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {typeof progress === 'number' && !Number.isNaN(progress) && (
        <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#0B1220] border border-[#29374A] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-panel ${t.bar}`}
            style={{ width: `${Math.max(4, Math.min(100, Math.round(progress)))}%` }}
          />
        </div>
      )}

      {hint && (
        <p className="mt-2.5 text-xs text-[#9AA9BC] leading-relaxed">{hint}</p>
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
    className={`rounded-xl border border-[#29374A] bg-[#151F30] overflow-hidden flex flex-col ${className}`}
  >
    {(title || description || actions) && (
      <div className="px-5 py-4 border-b border-[#29374A] bg-[#101A2B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {title && (
            <h3 className="font-display text-sm sm:text-[15px] font-semibold text-[#F4F7FB] tracking-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-xs text-[#9AA9BC] mt-0.5 leading-snug">{description}</p>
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
      <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#F4F7FB]">
        {title}
      </h2>
      {subtitle && <p className="text-xs text-[#9AA9BC] mt-0.5">{subtitle}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

export const AdminStatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const map = {
    active: { cls: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30', dot: 'bg-[#35C98A]' },
    published: { cls: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30', dot: 'bg-[#35C98A]' },
    captured: { cls: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30', dot: 'bg-[#35C98A]' },
    processed: { cls: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30', dot: 'bg-[#35C98A]' },
    manual: { cls: 'bg-[#6D9EFF]/12 text-[#6D9EFF] border-[#6D9EFF]/30', dot: 'bg-[#6D9EFF]' },
    autopay: { cls: 'bg-[#45CDBB]/12 text-[#45CDBB] border-[#45CDBB]/30', dot: 'bg-[#45CDBB]' },
    draft: { cls: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]', dot: 'bg-[#9AA9BC]' },
    pending: { cls: 'bg-[#E9B45B]/12 text-[#E9B45B] border-[#E9B45B]/30', dot: 'bg-[#E9B45B]' },
    created: { cls: 'bg-[#E9B45B]/12 text-[#E9B45B] border-[#E9B45B]/30', dot: 'bg-[#E9B45B]' },
    authorized: { cls: 'bg-[#6D9EFF]/12 text-[#6D9EFF] border-[#6D9EFF]/30', dot: 'bg-[#6D9EFF]' },
    past_due: { cls: 'bg-[#E9B45B]/15 text-[#E9B45B] border-[#E9B45B]/35', dot: 'bg-[#E9B45B]' },
    ignored: { cls: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]', dot: 'bg-[#9AA9BC]' },
    cancelled: { cls: 'bg-[#EF747B]/12 text-[#EF747B] border-[#EF747B]/30', dot: 'bg-[#EF747B]' },
    failed: { cls: 'bg-[#EF747B]/12 text-[#EF747B] border-[#EF747B]/30', dot: 'bg-[#EF747B]' },
    expired: { cls: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]', dot: 'bg-[#9AA9BC]' },
    refunded: { cls: 'bg-[#1B293B] text-[#F4F7FB] border-[#29374A]', dot: 'bg-[#9AA9BC]' },
  };
  const entry = map[s] || { cls: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]', dot: 'bg-[#9AA9BC]' };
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
    live: 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30',
    test: 'bg-[#E9B45B]/12 text-[#E9B45B] border-[#E9B45B]/30',
    synthetic: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]',
    unknown: 'bg-[#1B293B] text-[#9AA9BC] border-[#29374A]',
  };
  const dots = {
    live: 'bg-[#35C98A]',
    test: 'bg-[#E9B45B]',
    synthetic: 'bg-[#9AA9BC]',
    unknown: 'bg-[#9AA9BC]',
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#9AA9BC]">
      <div>
        Showing page <strong className="text-[#F4F7FB] font-mono">{pagination.page}</strong> of{' '}
        <strong className="text-[#F4F7FB] font-mono">{pagination.totalPages}</strong> (
        <span className="font-mono">{pagination.total}</span> total records)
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
          className="rounded-xl border border-[#29374A] bg-[#151F30] p-5 space-y-3"
        >
          <div className="h-3 w-28 rounded bg-[#1B293B] animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-20 rounded bg-[#1B293B] animate-pulse motion-reduce:animate-none" />
          <div className="h-3 w-36 rounded bg-[#0B1220] animate-pulse motion-reduce:animate-none" />
        </div>
      ))}
    </div>
    <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-6 space-y-3">
      <div className="h-4 w-44 rounded bg-[#1B293B] animate-pulse motion-reduce:animate-none" />
      <div className="h-24 w-full rounded-xl bg-[#0B1220] border border-[#29374A] animate-pulse motion-reduce:animate-none" />
      <p className="text-xs text-[#9AA9BC] pt-1">{label}</p>
    </div>
  </div>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <div className="rounded-xl border border-[#EF747B]/30 bg-[#EF747B]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#F4F7FB]">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-lg bg-[#EF747B]/15 text-[#EF747B] border border-[#EF747B]/30 flex items-center justify-center shrink-0">
        <AlertCircle className="h-4 w-4" />
      </div>
      <span className="font-medium leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <Button
        size="sm"
        variant="outline"
        onClick={onRetry}
        className="h-8 text-xs shrink-0 border-[#EF747B]/35 text-[#EF747B] hover:bg-[#EF747B]/10"
      >
        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
        Retry
      </Button>
    )}
  </div>
);

export const AdminEmptyState = ({ icon: Icon = Inbox, title, description, action = null }) => (
  <div className="rounded-xl border border-dashed border-[#29374A] bg-[#0B1220]/70 p-10 text-center space-y-2.5">
    <div className="h-11 w-11 rounded-xl bg-[#151F30] border border-[#29374A] flex items-center justify-center mx-auto">
      <Icon className="h-5 w-5 text-[#9AA9BC]" />
    </div>
    <p className="font-display text-sm font-semibold text-[#F4F7FB]">{title}</p>
    {description && (
      <p className="text-xs text-[#9AA9BC] max-w-md mx-auto leading-relaxed">{description}</p>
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
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1220]/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail inspector'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-[#151F30] border-l border-[#29374A] shadow-2xl flex flex-col animate-in slide-in-from-right duration-panel motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#29374A] bg-[#101A2B] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            {badge && <div>{badge}</div>}
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#F4F7FB] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#9AA9BC] truncate">{subtitle}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B] shrink-0"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[#29374A] bg-[#101A2B] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
