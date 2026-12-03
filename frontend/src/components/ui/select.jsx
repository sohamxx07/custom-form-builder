import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

const Select = React.forwardRef(({ className, style, children, ...props }, ref) => {
  const isDark = props['data-dark'] === 'true' || props['data-dark'] === true;

  return (
    <div className="relative">
      <select
        ref={ref}
        style={style}
        className={cn(
          'flex h-10 w-full appearance-none rounded-lg border px-3.5 py-2 pr-9 text-sm shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20 focus-visible:border-blue-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer font-medium',
          isDark
            ? 'border-white/10 bg-slate-900/40 text-slate-100 hover:border-white/20'
            : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className={cn(
          'absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none transition-colors',
          isDark ? 'text-slate-400' : 'text-slate-400'
        )}
      />
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
