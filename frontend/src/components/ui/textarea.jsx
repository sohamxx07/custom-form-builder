import React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <textarea
      className={cn(
        'flex min-h-[90px] w-full rounded-lg border px-3.5 py-2.5 text-sm transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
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
Textarea.displayName = 'Textarea';

export { Textarea };
