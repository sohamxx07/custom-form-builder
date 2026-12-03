import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-blue-200 bg-blue-50 text-blue-700 font-semibold',
  brand: 'border-transparent bg-blue-600 text-white font-semibold',
  secondary: 'border border-slate-200 bg-slate-100 text-slate-700 font-medium',
  destructive: 'border border-rose-200 bg-rose-50 text-rose-700 font-semibold',
  outline: 'border border-slate-300 bg-white text-slate-700 font-medium',
  success: 'border border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold',
  warning: 'border border-amber-200 bg-amber-50 text-amber-800 font-semibold',
  info: 'border border-sky-200 bg-sky-50 text-sky-700 font-semibold',
};

function Badge({ className, variant = 'default', ...props }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:ring-offset-2',
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
