import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-[#DDD6FE] bg-[#F1EEFF] text-[#5428D8] font-semibold shadow-2xs',
  brand: 'border-transparent bg-[#5428D8] text-white font-semibold shadow-2xs',
  secondary: 'border border-[#E3DCFF] bg-[#FAF9FF] text-[#19164B] font-medium',
  destructive: 'border border-rose-200 bg-rose-50 text-rose-700 font-semibold',
  outline: 'border border-[#DDD6FE] bg-white text-[#19164B] font-medium',
  success: 'border border-[#16A36A]/25 bg-[#16A36A]/10 text-[#16A36A] font-semibold',
  warning: 'border border-amber-200 bg-amber-50 text-amber-800 font-semibold',
  info: 'border border-[#3978E8]/25 bg-[#3978E8]/10 text-[#3978E8] font-semibold',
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
