import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-[#E7E3DA] bg-[#F1EFE9] text-[#292720] font-semibold',
  brand: 'border border-[#D97757]/30 bg-[#F8E9E2] text-[#B85637] font-semibold',
  midnight: 'border border-[#292720] bg-[#292720] text-[#F7F5F0] font-semibold',
  cyan: 'border border-[#4D766B]/25 bg-[#E8F0EB] text-[#4D766B] font-semibold',
  blue: 'border border-[#4D766B]/25 bg-[#E8F0EB] text-[#4D766B] font-semibold',
  secondary: 'border border-[#E7E3DA] bg-[#F7F5F0] text-[#68665F] font-medium',
  destructive: 'border border-[#C45C55]/30 bg-[#C45C55]/10 text-[#A8433D] font-semibold',
  outline: 'border border-[#D8D2C7] bg-white text-[#292720] font-medium',
  success: 'border border-[#368467]/25 bg-[#E8F0EB] text-[#368467] font-semibold',
  warning: 'border border-[#B98137]/30 bg-[#B98137]/10 text-[#966524] font-semibold',
  info: 'border border-[#4D766B]/25 bg-[#E8F0EB] text-[#4D766B] font-semibold',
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
