import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-[#DDD5FA] bg-[#EEEAFE] text-[#4B42B8] font-semibold',
  brand: 'border-transparent bg-[#635BDB] text-white font-semibold',
  midnight: 'border-transparent bg-[#14213D] text-white font-semibold',
  cyan: 'border border-[#20B8C5]/30 bg-[#E7F8FA] text-[#117A84] font-semibold',
  secondary: 'border border-[#E3E7F0] bg-[#F5F6FA] text-[#68738A] font-medium',
  destructive: 'border border-rose-200 bg-rose-50 text-rose-700 font-semibold',
  outline: 'border border-[#E3E7F0] bg-white text-[#172033] font-medium',
  success: 'border border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold',
  warning: 'border border-amber-200 bg-amber-50 text-amber-800 font-semibold',
  info: 'border border-[#20B8C5]/30 bg-[#E7F8FA] text-[#117A84] font-semibold',
};

function Badge({ className, variant = 'default', ...props }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#635BDB]/30 focus:ring-offset-2',
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
