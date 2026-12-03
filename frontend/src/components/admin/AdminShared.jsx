import React from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Loader2, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const AdminStatCard = ({ label, value, hint, icon: Icon, tone = 'blue' }) => {
  const toneClasses = {
    indigo: 'bg-blue-50 text-blue-600 border-blue-200',
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 text-rose-600 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm rounded-xl">
      <CardContent className="p-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 truncate">{value}</p>
          {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${toneClasses[tone] || toneClasses.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const AdminStatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const map = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    captured: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    processed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    manual: 'bg-blue-50 text-blue-700 border-blue-200',
    autopay: 'bg-sky-50 text-sky-700 border-sky-200',
    draft: 'bg-slate-100 text-slate-700 border-slate-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    created: 'bg-amber-50 text-amber-700 border-amber-200',
    authorized: 'bg-blue-50 text-blue-700 border-blue-200',
    past_due: 'bg-orange-50 text-orange-700 border-orange-200',
    ignored: 'bg-slate-100 text-slate-700 border-slate-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
    expired: 'bg-slate-100 text-slate-600 border-slate-300',
    refunded: 'bg-slate-100 text-slate-700 border-slate-300',
  };
  const cls = map[s] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${cls}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
};

export const AdminEnvironmentBadge = ({ gatewayMode }) => {
  const mode = String(gatewayMode || 'unknown').toLowerCase();
  const styles = {
    live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    test: 'bg-amber-50 text-amber-800 border-amber-200',
    synthetic: 'bg-slate-100 text-slate-700 border-slate-300',
    unknown: 'bg-slate-100 text-slate-600 border-slate-300',
  };
  const labels = {
    live: 'Live',
    test: 'Test Mode',
    synthetic: 'Synthetic',
    unknown: 'Unclassified',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
        styles[mode] || styles.unknown
      }`}
    >
      {labels[mode] || 'Unclassified'}
    </span>
  );
};

export const AdminPagination = ({ pagination, onPageChange, loading = false }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-slate-500">
      <div>
        Showing page <strong className="text-slate-900">{pagination.page}</strong> of{' '}
        <strong className="text-slate-900">{pagination.totalPages}</strong> ({pagination.total} total records)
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
  <Card className="border-slate-200 bg-white shadow-sm rounded-xl">
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      <span>{label}</span>
    </CardContent>
  </Card>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <Card className="border-rose-200 bg-rose-50/70 shadow-sm rounded-xl">
    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800">
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
        <span className="font-medium">{message}</span>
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

export const AdminEmptyState = ({ icon: Icon = Inbox, title, description, action = null }) => (
  <Card className="border-slate-200 bg-white shadow-sm rounded-xl">
    <CardContent className="p-10 text-center space-y-2">
      <Icon className="h-8 w-8 text-slate-400 mx-auto" />
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {description && <p className="text-xs text-slate-500 max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </CardContent>
  </Card>
);
