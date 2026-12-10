import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A] font-semibold',
  brand: 'border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] font-semibold',
  midnight: 'border border-[#0F172A] bg-[#0F172A] text-white font-semibold',
  cyan: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] font-semibold',
  blue: 'border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] font-semibold',
  secondary: 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] font-medium',
  destructive: 'border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-semibold',
  outline: 'border border-[#CBD5E1] bg-white text-[#0F172A] font-medium',
  success: 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] font-semibold',
  warning: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] font-semibold',
  info: 'border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] font-semibold',
};

function Badge({ className, variant = 'default', ...props }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#D97757]/30',
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
