import React from 'react';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const AdminStatCard = ({ label, value, hint, icon: Icon, tone = 'indigo' }) => {
  const toneClasses = {
    indigo: 'bg-[#F1EEFF] text-[#5428D8] border-[#DDD6FE]',
    emerald: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25',
    blue: 'bg-[#EFF6FF] text-[#3978E8] border-[#3978E8]/25',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 text-rose-600 border-rose-200',
  };

  return (
    <Card className="border-[#E3DCFF] bg-white shadow-card">
      <CardContent className="p-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E5B85]">{label}</p>
          <p className="text-2xl font-black text-[#19164B] mt-1 truncate">{value}</p>
          {hint && <p className="text-[11px] text-[#5E5B85] mt-1">{hint}</p>}
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${toneClasses[tone] || toneClasses.indigo}`}>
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
    active: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25',
    captured: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25',
    processed: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/25',
    manual: 'bg-[#F1EEFF] text-[#5428D8] border-[#DDD6FE]',
    autopay: 'bg-[#EFF6FF] text-[#3978E8] border-[#3978E8]/25',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    created: 'bg-amber-50 text-amber-700 border-amber-200',
    authorized: 'bg-blue-50 text-blue-700 border-blue-200',
    past_due: 'bg-orange-50 text-orange-700 border-orange-200',
    ignored: 'bg-slate-100 text-slate-700 border-slate-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
    expired: 'bg-slate-100 text-slate-600 border-slate-300',
    refunded: 'bg-purple-50 text-purple-700 border-purple-200',
  };
  const cls = map[s] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${cls}`}>
      {status}
    </span>
  );
};

export const AdminPagination = ({ pagination, onPageChange, loading = false }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#5E5B85]">
      <div>
        Showing page <strong className="text-[#19164B]">{pagination.page}</strong> of{' '}
        <strong className="text-[#19164B]">{pagination.totalPages}</strong> ({pagination.total} total records)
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
  <Card className="border-[#E3DCFF] bg-white shadow-card">
    <CardContent className="p-10 flex items-center justify-center gap-3 text-sm text-[#5E5B85]">
      <Loader2 className="h-5 w-5 animate-spin text-[#5428D8]" />
      <span>{label}</span>
    </CardContent>
  </Card>
);

export const AdminErrorState = ({ message, onRetry }) => (
  <Card className="border-rose-200 bg-rose-50/70 shadow-sm">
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
