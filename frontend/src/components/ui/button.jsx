import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] text-white font-semibold shadow-2xs',
    brand:
      'bg-[#0F172A] hover:bg-[#1E293B] active:bg-[#020617] text-white border border-[#0F172A] shadow-2xs',
    cyan:
      'bg-[#0D9488] hover:bg-[#0F766E] active:bg-[#115E59] text-white font-semibold shadow-2xs',
    destructive:
      'bg-[#EF4444] hover:bg-[#DC2626] active:bg-[#B91C1C] text-white font-semibold shadow-2xs',
    outline:
      'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#94A3B8]',
    secondary:
      'bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4338CA] border border-[#C7D2FE]',
    ghost:
      'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
    link:
      'text-[#4F46E5] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-[#10B981] hover:bg-[#059669] active:bg-[#047857] text-white font-semibold shadow-2xs',
  },
  size: {
    default: 'h-10 px-4 py-2 text-sm gap-2',
    sm: 'h-9 rounded-[10px] px-3.5 text-xs gap-1.5',
    lg: 'h-11 rounded-[10px] px-6 text-sm font-semibold gap-2',
    icon: 'h-9 w-9 rounded-[10px] p-0',
  },
};

const Button = React.forwardRef(
  ({ className, variant = 'default', size = 'default', disabled, asChild, children, ...props }, ref) => {
    const combinedClassName = cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-[10px] font-semibold transition-all duration-micro active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 disabled:transform-none select-none cursor-pointer',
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
