import React from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Loader2, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const AdminStatCard = ({ label, value, hint, icon: Icon, tone = 'indigo' }) => {
  const toneClasses = {
    indigo: 'bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] border-[#DDD5FA]',
    cyan: 'bg-gradient-to-br from-[#E7F8FA] to-[#D1F2F5] text-[#117A84] border-[#B9ECEF]',
    blue: 'bg-gradient-to-br from-[#EEEAFE] to-[#E3DCFD] text-[#635BDB] border-[#DDD5FA]',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 text-rose-600 border-rose-200',
    slate: 'bg-[#F5F6FA] text-[#14213D] border-[#E3E7F0]',
  };

  const borderClasses = {
    indigo: 'border-l-[#635BDB]',
    cyan: 'border-l-[#20B8C5]',
    blue: 'border-l-[#635BDB]',
    emerald: 'border-l-emerald-500',
    amber: 'border-l-amber-500',
    rose: 'border-l-rose-500',
    slate: 'border-l-[#14213D]',
  };

  const dotClasses = {
    indigo: 'bg-[#635BDB]',
    cyan: 'bg-[#20B8C5]',
    blue: 'bg-[#635BDB]',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    slate: 'bg-[#14213D]',
  };

  return (
    <Card
      className={`border-[#E3E7F0] border-l-4 ${
        borderClasses[tone] || borderClasses.indigo
      } bg-white shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-150 rounded-xl`}
    >
      <CardContent className="p-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68738A] flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClasses[tone] || dotClasses.indigo}`} />
            <span className="truncate">{label}</span>
          </p>
          <p className="text-2xl font-bold text-[#172033] mt-1.5 truncate tabular-nums">{value}</p>
          {hint && <p className="text-xs text-[#68738A] mt-1">{hint}</p>}
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${toneClasses[tone] || toneClasses.indigo}`}>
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
    active: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
    published: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
    captured: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
    processed: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
    manual: { cls: 'bg-[#EEEAFE] text-[#4B42B8] border-[#DDD5FA]', dot: 'bg-[#635BDB]' },
    autopay: { cls: 'bg-[#E7F8FA] text-[#117A84] border-[#B9ECEF]', dot: 'bg-[#20B8C5]' },
    draft: { cls: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]', dot: 'bg-[#68738A]' },
    pending: { cls: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
    created: { cls: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
    authorized: { cls: 'bg-[#EEEAFE] text-[#4B42B8] border-[#DDD5FA]', dot: 'bg-[#635BDB]' },
    past_due: { cls: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
    ignored: { cls: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]', dot: 'bg-[#68738A]' },
    cancelled: { cls: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
    failed: { cls: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
    expired: { cls: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]', dot: 'bg-[#68738A]' },
    refunded: { cls: 'bg-[#F5F6FA] text-[#172033] border-[#E3E7F0]', dot: 'bg-[#14213D]' },
  };
  const entry = map[s] || { cls: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]', dot: 'bg-[#68738A]' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${entry.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${entry.dot}`} />
      <span>{String(status || '').replace(/_/g, ' ')}</span>
    </span>
  );
};

export const AdminEnvironmentBadge = ({ gatewayMode }) => {
  const mode = String(gatewayMode || 'unknown').toLowerCase();
  const styles = {
    live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    test: 'bg-amber-50 text-amber-800 border-amber-200',
    synthetic: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]',
    unknown: 'bg-[#F5F6FA] text-[#68738A] border-[#E3E7F0]',
  };
  const dots = {
    live: 'bg-emerald-500',
    test: 'bg-amber-500',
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#68738A]">
      <div>
        Showing page <strong className="text-[#172033]">{pagination.page}</strong> of{' '}
        <strong className="text-[#172033]">{pagination.totalPages}</strong> ({pagination.total} total records)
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
  <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl">
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-[#68738A]">
      <Loader2 className="h-5 w-5 animate-spin text-[#635BDB]" />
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
  <Card className="border-[#E3E7F0] bg-white shadow-card rounded-xl">
    <CardContent className="p-10 text-center space-y-2">
      <Icon className="h-8 w-8 text-[#68738A] mx-auto" />
      <p className="text-sm font-semibold text-[#172033]">{title}</p>
      {description && <p className="text-xs text-[#68738A] max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </CardContent>
  </Card>
);
