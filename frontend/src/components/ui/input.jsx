import React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, density = 'default', ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <input
      type={type}
      className={cn(
        'flex w-full rounded-lg border transition-colors duration-micro file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
        density === 'compact' ? 'h-8 px-2.5 py-1.5 text-xs' : 'h-10 px-3.5 py-2 text-sm',
        isExplicitLight
          ? 'border-[#D5DBE7] bg-white text-[#172033] placeholder:text-[#94A0B8] hover:border-[#B8C2D4] focus-visible:ring-[#45CDBB]/25 focus-visible:border-[#45CDBB]'
          : 'border-[#29374A] bg-[#0B1220] text-[#F4F7FB] placeholder:text-[#9AA9BC]/65 hover:border-[#3A4D66] focus-visible:ring-[#45CDBB]/25 focus-visible:border-[#45CDBB]',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
