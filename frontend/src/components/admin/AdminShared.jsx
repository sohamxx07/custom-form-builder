import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const TONE_MAP = {
  indigo: {
    iconBox: 'bg-[#4D766B]/12 text-[#4D766B] border-[#4D766B]/25',
    dot: 'bg-[#4D766B]',
    bar: 'bg-[#4D766B]',
    topAccent: 'from-[#4D766B]/70 via-[#4D766B]/20 to-transparent',
  },
  cyan: {
    iconBox: 'bg-[#D97757]/12 text-[#D97757] border-[#D97757]/25',
    dot: 'bg-[#D97757]',
    bar: 'bg-[#D97757]',
    topAccent: 'from-[#D97757]/75 via-[#D97757]/20 to-transparent',
  },
  blue: {
    iconBox: 'bg-[#4D766B]/12 text-[#4D766B] border-[#4D766B]/25',
    dot: 'bg-[#4D766B]',
    bar: 'bg-[#4D766B]',
    topAccent: 'from-[#4D766B]/75 via-[#4D766B]/20 to-transparent',
  },
  emerald: {
    iconBox: 'bg-[#368467]/12 text-[#368467] border-[#368467]/25',
    dot: 'bg-[#368467]',
    bar: 'bg-[#368467]',
    topAccent: 'from-[#368467]/75 via-[#368467]/20 to-transparent',
  },
  amber: {
    iconBox: 'bg-[#B98137]/12 text-[#B98137] border-[#B98137]/25',
    dot: 'bg-[#B98137]',
    bar: 'bg-[#B98137]',
    topAccent: 'from-[#B98137]/75 via-[#B98137]/20 to-transparent',
  },
  rose: {
    iconBox: 'bg-[#C45C55]/12 text-[#C45C55] border-[#C45C55]/25',
    dot: 'bg-[#C45C55]',
    bar: 'bg-[#C45C55]',
    topAccent: 'from-[#C45C55]/75 via-[#C45C55]/20 to-transparent',
  },
  slate: {
    iconBox: 'bg-[#F1EFE9] text-[#292720] border-[#E7E3DA]',
    dot: 'bg-[#68665F]',
    bar: 'bg-[#68665F]',
    topAccent: 'from-[#68665F]/50 via-[#68665F]/10 to-transparent',
  },
};

export const AdminPageHeader = ({
  badge = null,
  title,
  description = null,
  scopeNotice = null,
  actions = null,
}) => (
  <header className="rounded-xl border border-[#E7E3DA] bg-gradient-to-br from-[#FFFFFF] via-[#F1EFE9] to-[#F7F5F0] px-5 py-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        {badge && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#4D766B]/12 border border-[#4D766B]/25 text-[11px] font-semibold text-[#4D766B]">
            {badge}
          </span>
        )}
        {scopeNotice}
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#292720] leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-[#68665F] leading-relaxed max-w-2xl">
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
  <div className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
    {onSearchChange && (
      <div className="relative w-full lg:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68665F] pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E7E3DA] bg-[#F7F5F0] text-xs sm:text-sm text-[#292720] placeholder:text-[#68665F]/70 focus:outline-none focus:border-[#4D766B] focus:ring-2 focus:ring-[#4D766B]/20 transition-colors duration-micro"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68665F] hover:text-[#292720] cursor-pointer"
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
          className="h-9 px-3 text-xs text-[#68665F] hover:text-[#292720]"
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
    <div className="group relative overflow-hidden rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-5 transition-colors duration-micro hover:border-[#E7E3DA]">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${t.topAccent} opacity-80 group-hover:opacity-100 transition-opacity duration-micro`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${t.dot}`} />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68665F] leading-snug">
              {label}
            </p>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
            <p className="font-display text-3xl sm:text-[32px] leading-none font-bold tracking-tight text-[#292720] tabular-nums">
              {value}
            </p>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-[#F1EFE9] border border-[#E7E3DA] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#292720]">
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
        <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#F7F5F0] border border-[#E7E3DA] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-panel ${t.bar}`}
            style={{ width: `${Math.max(4, Math.min(100, Math.round(progress)))}%` }}
          />
        </div>
      )}

      {hint && (
        <p className="mt-2.5 text-xs text-[#68665F] leading-relaxed">{hint}</p>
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
    className={`rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] overflow-hidden flex flex-col ${className}`}
  >
    {(title || description || actions) && (
      <div className="px-5 py-4 border-b border-[#E7E3DA] bg-[#F1EFE9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {title && (
            <h3 className="font-display text-sm sm:text-[15px] font-semibold text-[#292720] tracking-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-xs text-[#68665F] mt-0.5 leading-snug">{description}</p>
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
      <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#292720]">
        {title}
      </h2>
      {subtitle && <p className="text-xs text-[#68665F] mt-0.5">{subtitle}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

export const AdminStatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const map = {
    active: { cls: 'bg-[#368467]/12 text-[#368467] border-[#368467]/30', dot: 'bg-[#368467]' },
    published: { cls: 'bg-[#368467]/12 text-[#368467] border-[#368467]/30', dot: 'bg-[#368467]' },
    captured: { cls: 'bg-[#368467]/12 text-[#368467] border-[#368467]/30', dot: 'bg-[#368467]' },
    processed: { cls: 'bg-[#368467]/12 text-[#368467] border-[#368467]/30', dot: 'bg-[#368467]' },
    manual: { cls: 'bg-[#4D766B]/12 text-[#4D766B] border-[#4D766B]/30', dot: 'bg-[#4D766B]' },
    autopay: { cls: 'bg-[#D97757]/12 text-[#D97757] border-[#D97757]/30', dot: 'bg-[#D97757]' },
    draft: { cls: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]', dot: 'bg-[#68665F]' },
    pending: { cls: 'bg-[#B98137]/12 text-[#B98137] border-[#B98137]/30', dot: 'bg-[#B98137]' },
    created: { cls: 'bg-[#B98137]/12 text-[#B98137] border-[#B98137]/30', dot: 'bg-[#B98137]' },
    authorized: { cls: 'bg-[#4D766B]/12 text-[#4D766B] border-[#4D766B]/30', dot: 'bg-[#4D766B]' },
    past_due: { cls: 'bg-[#B98137]/15 text-[#B98137] border-[#B98137]/35', dot: 'bg-[#B98137]' },
    ignored: { cls: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]', dot: 'bg-[#68665F]' },
    cancelled: { cls: 'bg-[#C45C55]/12 text-[#C45C55] border-[#C45C55]/30', dot: 'bg-[#C45C55]' },
    failed: { cls: 'bg-[#C45C55]/12 text-[#C45C55] border-[#C45C55]/30', dot: 'bg-[#C45C55]' },
    expired: { cls: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]', dot: 'bg-[#68665F]' },
    refunded: { cls: 'bg-[#F1EFE9] text-[#292720] border-[#E7E3DA]', dot: 'bg-[#68665F]' },
  };
  const entry = map[s] || { cls: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]', dot: 'bg-[#68665F]' };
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
    live: 'bg-[#368467]/12 text-[#368467] border-[#368467]/30',
    test: 'bg-[#B98137]/12 text-[#B98137] border-[#B98137]/30',
    synthetic: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]',
    unknown: 'bg-[#F1EFE9] text-[#68665F] border-[#E7E3DA]',
  };
  const dots = {
    live: 'bg-[#368467]',
    test: 'bg-[#B98137]',
    synthetic: 'bg-[#68665F]',
    unknown: 'bg-[#68665F]',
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#68665F]">
      <div>
        Showing page <strong className="text-[#292720] font-mono">{pagination.page}</strong> of{' '}
        <strong className="text-[#292720] font-mono">{pagination.totalPages}</strong> (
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
          className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-5 space-y-3"
        >
          <div className="h-3 w-28 rounded bg-[#F1EFE9] animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-20 rounded bg-[#F1EFE9] animate-pulse motion-reduce:animate-none" />
          <div className="h-3 w-36 rounded bg-[#F7F5F0] animate-pulse motion-reduce:animate-none" />
        </div>
      ))}
    </div>
    <div className="rounded-xl border border-[#E7E3DA] bg-[#FFFFFF] p-6 space-y-3">
      <div className="h-4 w-44 rounded bg-[#F1EFE9] animate-pulse motion-reduce:animate-none" />
      <div className="h-24 w-full rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] animate-pulse motion-reduce:animate-none" />
      <p className="text-xs text-[#68665F] pt-1">{label}</p>
    </div>
  </div>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <div className="rounded-xl border border-[#C45C55]/30 bg-[#C45C55]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#292720]">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-lg bg-[#C45C55]/15 text-[#C45C55] border border-[#C45C55]/30 flex items-center justify-center shrink-0">
        <AlertCircle className="h-4 w-4" />
      </div>
      <span className="font-medium leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <Button
        size="sm"
        variant="outline"
        onClick={onRetry}
        className="h-8 text-xs shrink-0 border-[#C45C55]/35 text-[#C45C55] hover:bg-[#C45C55]/10"
      >
        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
        Retry
      </Button>
    )}
  </div>
);

export const AdminEmptyState = ({ icon: Icon = Inbox, title, description, action = null }) => (
  <div className="rounded-xl border border-dashed border-[#E7E3DA] bg-[#F7F5F0]/70 p-10 text-center space-y-2.5">
    <div className="h-11 w-11 rounded-xl bg-[#FFFFFF] border border-[#E7E3DA] flex items-center justify-center mx-auto">
      <Icon className="h-5 w-5 text-[#68665F]" />
    </div>
    <p className="font-display text-sm font-semibold text-[#292720]">{title}</p>
    {description && (
      <p className="text-xs text-[#68665F] max-w-md mx-auto leading-relaxed">{description}</p>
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
      className="fixed inset-0 z-50 flex justify-end bg-[#F7F5F0]/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail inspector'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-[#FFFFFF] border-l border-[#E7E3DA] shadow-2xl flex flex-col animate-in slide-in-from-right duration-panel motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E7E3DA] bg-[#F1EFE9] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            {badge && <div>{badge}</div>}
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#292720] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#68665F] truncate">{subtitle}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9] shrink-0"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[#E7E3DA] bg-[#F1EFE9] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
