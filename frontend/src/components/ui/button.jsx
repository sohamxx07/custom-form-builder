import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-[#5428D8] hover:bg-[#461EC0] active:bg-[#3A16A8] text-white shadow-sm hover:shadow-md shadow-[#5428D8]/25 active:scale-[0.98]',
    brand:
      'bg-[#21145C] hover:bg-[#2B1B74] active:bg-[#190F47] text-white shadow-sm hover:shadow-md active:scale-[0.98]',
    destructive:
      'bg-rose-600 text-white shadow-sm hover:bg-rose-700 hover:shadow-md active:scale-[0.98]',
    outline:
      'border border-[#DDD6FE] bg-white shadow-sm hover:bg-[#FAF9FF] hover:text-[#19164B] hover:border-[#5428D8]/45 text-[#19164B] active:scale-[0.98]',
    secondary:
      'bg-[#F1EEFF] text-[#5428D8] hover:bg-[#E5DFFF] border border-[#5428D8]/20 font-semibold active:scale-[0.98]',
    ghost:
      'hover:bg-[#F1EEFF] hover:text-[#5428D8] text-[#4E4B78] active:scale-[0.98]',
    link: 'text-[#5428D8] underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-[#16A36A] text-white shadow-sm hover:bg-[#128A59] hover:shadow-md active:scale-[0.98]',
  },
  size: {
    default: 'h-10 px-4 py-2 text-sm gap-2',
    sm: 'h-9 rounded-xl px-3.5 text-xs gap-1.5',
    lg: 'h-12 rounded-xl px-7 text-base font-semibold gap-2',
    icon: 'h-9 w-9 rounded-xl p-0',
  },
};

const Button = React.forwardRef(
  ({ className, variant = 'default', size = 'default', disabled, asChild, children, ...props }, ref) => {
    const combinedClassName = cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5428D8]/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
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
