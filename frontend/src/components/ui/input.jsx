import React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, density = 'default', ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <input
      type={type}
      className={cn(
        'flex w-full rounded-[10px] border transition-colors duration-micro file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#64748B] disabled:opacity-75',
        density === 'compact' ? 'h-8 px-2.5 py-1.5 text-xs' : 'h-10 px-3.5 py-2 text-sm',
        isExplicitLight
          ? 'border-[#E2E8F0] bg-white text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus-visible:ring-[#4F46E5]/20 focus-visible:border-[#4F46E5]'
          : 'border-[#E2E8F0] bg-white text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus-visible:ring-[#4F46E5]/20 focus-visible:border-[#4F46E5]',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
