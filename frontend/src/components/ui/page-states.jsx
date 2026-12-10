import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent } from './card';

/**
 * Consistent page header for Creator Workspace & Super Admin sections.
 */
export const PageHeader = ({ title, description, badge = null, actions = null }) => (
  <div className="bg-[#151F30] rounded-2xl border border-[#29374A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="space-y-1 min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F4F7FB]">
          {title}
        </h1>
        {badge}
      </div>
      {description && <p className="text-xs sm:text-sm text-[#9AA9BC]">{description}</p>}
    </div>
    {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
  </div>
);

/**
 * Unified inline alert banner supporting info, success, warning, and error tones.
 */
export const AlertBanner = ({ variant = 'info', title, children, onDismiss, action = null }) => {
  const styles = {
    info: { wrap: 'border-[#6D9EFF]/35 bg-[#6D9EFF]/10 text-[#F4F7FB]', Icon: Info, iconCls: 'text-[#6D9EFF]' },
    cyan: { wrap: 'border-[#45CDBB]/35 bg-[#45CDBB]/10 text-[#F4F7FB]', Icon: Info, iconCls: 'text-[#45CDBB]' },
    success: { wrap: 'border-[#35C98A]/35 bg-[#35C98A]/10 text-[#F4F7FB]', Icon: CheckCircle2, iconCls: 'text-[#35C98A]' },
    warning: { wrap: 'border-[#E9B45B]/35 bg-[#E9B45B]/10 text-[#F4F7FB]', Icon: AlertTriangle, iconCls: 'text-[#E9B45B]' },
    error: { wrap: 'border-[#EF747B]/35 bg-[#EF747B]/10 text-[#F4F7FB]', Icon: AlertCircle, iconCls: 'text-[#EF747B]' },
  };
  const cfg = styles[variant] || styles.info;
  const Icon = cfg.Icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${cfg.wrap}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${cfg.iconCls}`} />
        <div className="space-y-0.5 min-w-0">
          {title && <p className="font-semibold text-[#F4F7FB]">{title}</p>}
          {children && <div className="leading-relaxed text-[#9AA9BC]">{children}</div>}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-1 rounded-md hover:bg-white/10 text-[#9AA9BC] hover:text-[#F4F7FB] cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const LoadingState = ({ label = 'Loading data...' }) => (
  <Card>
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-[#9AA9BC]">
      <Loader2 className="h-5 w-5 animate-spin text-[#45CDBB]" />
      <span>{label}</span>
    </CardContent>
  </Card>
);

export const ErrorState = ({ title = 'Unable to load data', message, onRetry }) => (
  <Card className="border-[#EF747B]/35 bg-[#EF747B]/10">
    <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#F4F7FB]">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-[#EF747B] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{title}</p>
          {message && <p className="text-[#9AA9BC]">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="h-8 text-xs shrink-0">
          <RefreshCw className="h-3.5 w-3.5 mr-1" />
          Retry
        </Button>
      )}
    </CardContent>
  </Card>
);

export const EmptyState = ({ icon: Icon, title, description, action = null }) => (
  <Card>
    <CardContent className="p-10 text-center space-y-3">
      {Icon && (
        <div className="h-12 w-12 rounded-xl bg-[#1B293B] border border-[#29374A] text-[#45CDBB] mx-auto flex items-center justify-center">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="space-y-1 max-w-md mx-auto">
        <p className="font-display text-sm font-bold text-[#F4F7FB]">{title}</p>
        {description && <p className="text-xs text-[#9AA9BC] leading-relaxed">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </CardContent>
  </Card>
);
