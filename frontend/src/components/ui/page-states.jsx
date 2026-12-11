import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent } from './card';

/**
 * Consistent page header for Creator Workspace & Super Admin sections.
 */
export const PageHeader = ({ title, description, badge = null, actions = null }) => (
  <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
    <div className="space-y-1 min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
          {title}
        </h1>
        {badge}
      </div>
      {description && <p className="text-xs sm:text-sm text-[#475569]">{description}</p>}
    </div>
    {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
  </div>
);

/**
 * Unified inline alert banner supporting info, success, warning, and error tones.
 */
export const AlertBanner = ({ variant = 'info', title, children, onDismiss, action = null }) => {
  const styles = {
    info: { wrap: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#0F172A]', Icon: Info, iconCls: 'text-[#4F46E5]' },
    cyan: { wrap: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#0F172A]', Icon: Info, iconCls: 'text-[#4F46E5]' },
    success: { wrap: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#0F172A]', Icon: CheckCircle2, iconCls: 'text-[#10B981]' },
    warning: { wrap: 'border-[#FDE68A] bg-[#FFFBEB] text-[#0F172A]', Icon: AlertTriangle, iconCls: 'text-[#F59E0B]' },
    error: { wrap: 'border-[#FECACA] bg-[#FEF2F2] text-[#0F172A]', Icon: AlertCircle, iconCls: 'text-[#EF4444]' },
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
          {title && <p className="font-semibold text-[#0F172A]">{title}</p>}
          {children && <div className="leading-relaxed text-[#475569]">{children}</div>}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-1 rounded-md hover:bg-[#0F172A]/8 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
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
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-[#475569]">
      <Loader2 className="h-5 w-5 animate-spin text-[#4F46E5]" />
      <span>{label}</span>
    </CardContent>
  </Card>
);

export const ErrorState = ({ title = 'Unable to load data', message, onRetry }) => (
  <Card className="border-[#FECACA] bg-[#FEF2F2]">
    <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0F172A]">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{title}</p>
          {message && <p className="text-[#475569]">{message}</p>}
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
        <div className="h-12 w-12 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] mx-auto flex items-center justify-center">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="space-y-1 max-w-md mx-auto">
        <p className="font-display text-sm font-bold text-[#0F172A]">{title}</p>
        {description && <p className="text-xs text-[#475569] leading-relaxed">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </CardContent>
  </Card>
);
