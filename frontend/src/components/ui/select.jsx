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
          'flex w-full appearance-none rounded-lg border pr-9 transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer font-medium',
          density === 'compact' ? 'h-8 px-2.5 py-1.5 text-xs' : 'h-10 px-3.5 py-2 text-sm',
          isExplicitLight
            ? 'border-[#D5DBE7] bg-white text-[#172033] hover:border-[#B8C2D4] focus-visible:ring-[#45CDBB]/25 focus-visible:border-[#45CDBB]'
            : 'border-[#29374A] bg-[#0B1220] text-[#F4F7FB] hover:border-[#3A4D66] focus-visible:ring-[#45CDBB]/25 focus-visible:border-[#45CDBB]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className={cn(
          'absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none transition-colors duration-micro',
          isExplicitLight ? 'text-[#68738A]' : 'text-[#9AA9BC]'
        )}
      />
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
