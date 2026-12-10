import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

const Select = React.forwardRef(({ className, style, children, density = 'default', ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <div className="relative">
      <select
        ref={ref}
        style={style}
        className={cn(
          'flex w-full appearance-none rounded-[10px] border pr-9 transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer font-medium',
          density === 'compact' ? 'h-8 px-2.5 py-1.5 text-xs' : 'h-10 px-3.5 py-2 text-sm',
          'border-[#D8D2C7] bg-white text-[#292720] hover:border-[#B9B2A5] focus-visible:ring-[#D97757]/25 focus-visible:border-[#D97757]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className={cn(
          'absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none transition-colors duration-micro text-[#68665F]'
        )}
      />
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
