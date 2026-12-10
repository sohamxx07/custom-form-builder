import React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  const isExplicitLight = props['data-dark'] === 'false' || props['data-dark'] === false;

  return (
    <textarea
      className={cn(
        'flex min-h-[90px] w-full rounded-[10px] border px-3.5 py-2.5 text-sm transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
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
Textarea.displayName = 'Textarea';

export { Textarea };
