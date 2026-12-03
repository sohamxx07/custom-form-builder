import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent } from './card';

/**
 * Consistent page header for Creator Workspace & Super Admin sections.
 */
export const PageHeader = ({ title, description, badge = null, actions = null }) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="space-y-1 min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {badge}
      </div>
      {description && <p className="text-xs sm:text-sm text-slate-500">{description}</p>}
    </div>
    {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
  </div>
);

/**
 * Unified inline alert banner supporting info, success, warning, and error tones.
 */
export const AlertBanner = ({ variant = 'info', title, children, onDismiss, action = null }) => {
  const styles = {
    info: { wrap: 'border-blue-200 bg-blue-50 text-blue-900', Icon: Info, iconCls: 'text-blue-600' },
    success: { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-900', Icon: CheckCircle2, iconCls: 'text-emerald-600' },
    warning: { wrap: 'border-amber-200 bg-amber-50 text-amber-950', Icon: AlertTriangle, iconCls: 'text-amber-600' },
    error: { wrap: 'border-rose-200 bg-rose-50 text-rose-900', Icon: AlertCircle, iconCls: 'text-rose-600' },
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
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className="leading-relaxed">{children}</div>}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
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
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-slate-600">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      <span>{label}</span>
    </CardContent>
  </Card>
);

export const ErrorState = ({ title = 'Unable to load data', message, onRetry }) => (
  <Card className="border-rose-200 bg-rose-50/70">
    <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{title}</p>
          {message && <p>{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="h-8 text-xs border-rose-200 bg-white">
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
        <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200 text-blue-600 mx-auto flex items-center justify-center">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="max-w-md mx-auto space-y-1">
        <p className="text-sm font-bold text-slate-900">{title}</p>
        {description && <p className="text-xs text-slate-500 leading-relaxed">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </CardContent>
  </Card>
);
