import React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  const isDark = props['data-dark'] === 'true' || props['data-dark'] === true;

  return (
    <textarea
      className={cn(
        'flex min-h-[90px] w-full rounded-lg border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20 focus-visible:border-blue-600 disabled:cursor-not-allowed disabled:opacity-50',
        isDark
          ? 'border-white/10 bg-slate-900/40 text-slate-100 placeholder:text-slate-400 hover:border-white/20'
          : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 hover:border-slate-400',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };
