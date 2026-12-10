import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-[#45CDBB] hover:bg-[#35B3A2] active:bg-[#2C9B8C] text-[#07131A] font-semibold shadow-2xs hover:-translate-y-px',
    brand:
      'bg-[#1B293B] hover:bg-[#23344A] active:bg-[#151F30] text-[#F4F7FB] border border-[#29374A] shadow-2xs hover:-translate-y-px',
    cyan:
      'bg-[#45CDBB] hover:bg-[#35B3A2] active:bg-[#2C9B8C] text-[#07131A] font-semibold shadow-2xs hover:-translate-y-px',
    destructive:
      'bg-[#EF747B] hover:bg-[#E25B63] active:bg-[#C94850] text-[#0B1220] font-semibold shadow-2xs',
    outline:
      'border border-[#29374A] bg-[#151F30] text-[#F4F7FB] hover:bg-[#1B293B] hover:border-[#3A4D66]',
    secondary:
      'bg-[#1B293B] hover:bg-[#23344A] text-[#F4F7FB] border border-[#29374A]',
    ghost:
      'text-[#9AA9BC] hover:bg-[#1B293B] hover:text-[#F4F7FB]',
    link:
      'text-[#45CDBB] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-[#35C98A] hover:bg-[#2BB379] active:bg-[#239664] text-[#07130E] font-semibold shadow-2xs hover:-translate-y-px',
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
      'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-all duration-micro active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220] disabled:pointer-events-none disabled:opacity-50 disabled:transform-none select-none cursor-pointer',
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
