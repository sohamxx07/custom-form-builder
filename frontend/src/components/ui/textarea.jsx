import React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <textarea
      className={cn(
        'flex min-h-[90px] w-full rounded-[10px] border px-3.5 py-2.5 text-sm transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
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
Textarea.displayName = 'Textarea';

export { Textarea };
