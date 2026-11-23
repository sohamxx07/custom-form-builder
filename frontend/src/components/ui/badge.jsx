import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-indigo-200/80 bg-indigo-50/90 text-[#3730A3] font-semibold shadow-2xs',
  brand: 'border-transparent bg-[#4F46E5] text-white font-semibold shadow-2xs',
  secondary: 'border border-slate-200/80 bg-slate-100 text-slate-700 font-medium',
  destructive: 'border border-rose-200 bg-rose-50 text-rose-700 font-semibold',
  outline: 'border border-slate-200 bg-white text-slate-700 font-medium',
  success: 'border border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold',
  warning: 'border border-amber-200 bg-amber-50 text-amber-800 font-semibold',
};

function Badge({ className, variant = 'default', ...props }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
