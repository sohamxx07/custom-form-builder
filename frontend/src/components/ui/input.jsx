import React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  const isDark = props['data-dark'] === 'true' || props['data-dark'] === true;

  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border px-3.5 py-2 text-sm shadow-2xs transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#8E8AB0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5428D8]/25 focus-visible:border-[#5428D8] disabled:cursor-not-allowed disabled:opacity-50',
        isDark
          ? 'border-white/10 bg-slate-900/40 text-slate-100 placeholder:text-slate-400 hover:border-white/20'
          : 'border-[#DDD6FE] bg-[#FAF9FF]/60 text-[#19164B] placeholder:text-[#8E8AB0] hover:border-[#5428D8]/40 focus-visible:bg-white',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
