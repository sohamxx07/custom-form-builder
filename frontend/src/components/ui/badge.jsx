import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
  default: 'border border-[#29374A] bg-[#1B293B] text-[#F4F7FB] font-semibold',
  brand: 'border border-[#45CDBB]/35 bg-[#45CDBB]/12 text-[#45CDBB] font-semibold',
  midnight: 'border border-[#29374A] bg-[#0B1220] text-[#F4F7FB] font-semibold',
  cyan: 'border border-[#45CDBB]/35 bg-[#45CDBB]/12 text-[#45CDBB] font-semibold',
  blue: 'border border-[#6D9EFF]/35 bg-[#6D9EFF]/12 text-[#6D9EFF] font-semibold',
  secondary: 'border border-[#29374A] bg-[#151F30] text-[#9AA9BC] font-medium',
  destructive: 'border border-[#EF747B]/35 bg-[#EF747B]/12 text-[#EF747B] font-semibold',
  outline: 'border border-[#29374A] bg-transparent text-[#F4F7FB] font-medium',
  success: 'border border-[#35C98A]/35 bg-[#35C98A]/12 text-[#35C98A] font-semibold',
  warning: 'border border-[#E9B45B]/35 bg-[#E9B45B]/12 text-[#E9B45B] font-semibold',
  info: 'border border-[#6D9EFF]/35 bg-[#6D9EFF]/12 text-[#6D9EFF] font-semibold',
};

function Badge({ className, variant = 'default', ...props }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#45CDBB]/30',
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
