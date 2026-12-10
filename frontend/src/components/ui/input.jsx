import React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, density = 'default', ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <input
      type={type}
      className={cn(
        'flex w-full rounded-[10px] border transition-colors duration-micro file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
        density === 'compact' ? 'h-8 px-2.5 py-1.5 text-xs' : 'h-10 px-3.5 py-2 text-sm',
        isExplicitLight
          ? 'border-[#D8D2C7] bg-white text-[#292720] placeholder:text-[#918E85] hover:border-[#B9B2A5] focus-visible:ring-[#D97757]/25 focus-visible:border-[#D97757]'
          : 'border-[#D8D2C7] bg-white text-[#292720] placeholder:text-[#918E85] hover:border-[#B9B2A5] focus-visible:ring-[#D97757]/25 focus-visible:border-[#D97757]',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
