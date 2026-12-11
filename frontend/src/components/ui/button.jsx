import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'cf-btn-shine bg-gradient-to-b from-[#4F46E5] to-[#4338CA] hover:from-[#4338CA] hover:to-[#3730A3] active:from-[#3730A3] active:to-[#312E81] text-white font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.08),0_6px_16px_-4px_rgba(79,70,229,0.35)] hover:-translate-y-[1px] hover:shadow-[0_8px_20px_-4px_rgba(79,70,229,0.45)]',
    publish:
      'cf-btn-shine bg-gradient-to-r from-[#4F46E5] via-[#4F46E5] to-[#4338CA] hover:from-[#4338CA] hover:to-[#3730A3] text-white font-semibold shadow-[0_4px_14px_-3px_rgba(79,70,229,0.45)] hover:-translate-y-[1px] hover:shadow-[0_8px_22px_-4px_rgba(79,70,229,0.52)]',
    brand:
      'bg-[#0F172A] hover:bg-[#1E293B] active:bg-[#020617] text-white border border-[#0F172A] shadow-2xs hover:-translate-y-[1px]',
    cyan:
      'bg-[#0D9488] hover:bg-[#0F766E] active:bg-[#115E59] text-white font-semibold shadow-2xs hover:-translate-y-[1px]',
    destructive:
      'bg-[#EF4444] hover:bg-[#DC2626] active:bg-[#B91C1C] text-white font-semibold shadow-2xs',
    outline:
      'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#94A3B8] shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
    secondary:
      'bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4338CA] border border-[#C7D2FE]',
    ghost:
      'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
    link:
      'text-[#4F46E5] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-[#10B981] hover:bg-[#059669] active:bg-[#047857] text-white font-semibold shadow-[0_4px_12px_-3px_rgba(16,185,129,0.4)] hover:-translate-y-[1px]',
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
