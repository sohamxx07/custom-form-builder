import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-[#D97757] hover:bg-[#C76546] active:bg-[#B4573A] text-white font-semibold shadow-2xs hover:-translate-y-px',
    brand:
      'bg-[#292720] hover:bg-[#3A372E] active:bg-[#1E1C17] text-[#F7F5F0] border border-[#292720] shadow-2xs hover:-translate-y-px',
    cyan:
      'bg-[#4D766B] hover:bg-[#3F6359] active:bg-[#34534A] text-white font-semibold shadow-2xs hover:-translate-y-px',
    destructive:
      'bg-[#C45C55] hover:bg-[#B04B45] active:bg-[#9B3F3A] text-white font-semibold shadow-2xs',
    outline:
      'border border-[#D8D2C7] bg-white text-[#292720] hover:bg-[#F1EFE9] hover:border-[#C5BEB2]',
    secondary:
      'bg-[#F1EFE9] hover:bg-[#E7E3DA] text-[#292720] border border-[#E7E3DA]',
    ghost:
      'text-[#68665F] hover:bg-[#F1EFE9] hover:text-[#292720]',
    link:
      'text-[#D97757] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-[#368467] hover:bg-[#2C6E56] active:bg-[#245B47] text-white font-semibold shadow-2xs hover:-translate-y-px',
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
      'inline-flex items-center justify-center whitespace-nowrap rounded-[10px] font-semibold transition-all duration-micro active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F5F0] disabled:pointer-events-none disabled:opacity-50 disabled:transform-none select-none cursor-pointer',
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
