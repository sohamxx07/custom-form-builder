import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-[#635BDB] hover:bg-[#5249CC] active:bg-[#463EB8] text-white shadow-xs hover:-translate-y-px hover:shadow-indigo-glow',
    brand:
      'bg-[#14213D] hover:bg-[#1C2D52] active:bg-[#0E172B] text-white shadow-xs hover:-translate-y-px hover:shadow-card-hover',
    cyan:
      'bg-[#20B8C5] hover:bg-[#199CA8] active:bg-[#14828D] text-white shadow-xs hover:-translate-y-px',
    destructive:
      'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-xs',
    outline:
      'border border-[#E3E7F0] bg-white text-[#172033] hover:bg-[#F5F6FA] hover:border-[#CBD2E1] shadow-2xs',
    secondary:
      'bg-[#EEEAFE] hover:bg-[#E3DCFD] text-[#4B42B8] border border-[#DDD5FA] shadow-2xs',
    ghost:
      'text-[#68738A] hover:bg-[#EEEAFE]/70 hover:text-[#172033]',
    link:
      'text-[#635BDB] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs hover:-translate-y-px',
  },
  size: {
    default: 'h-10 px-4 py-2 text-sm gap-2',
    sm: 'h-9 rounded-lg px-3.5 text-xs gap-1.5',
    lg: 'h-11 rounded-lg px-6 text-sm font-semibold gap-2',
    icon: 'h-9 w-9 rounded-lg p-0',
  },
};

const Button = React.forwardRef(
  ({ className, variant = 'default', size = 'default', disabled, asChild, children, ...props }, ref) => {
    const combinedClassName = cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BDB]/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:transform-none select-none cursor-pointer',
      buttonVariants.variant[variant] || buttonVariants.variant.default,
      buttonVariants.size[size] || buttonVariants.size.default,
      className
    );

    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children, {
        ref,
        className: cn(combinedClassName, children.props.className),
        ...props,
      });
    }

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={combinedClassName}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
