import React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = {
  variant: {
    default:
      'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-2xs',
    brand:
      'bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white shadow-2xs',
    destructive:
      'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-2xs',
    outline:
      'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-400 shadow-2xs',
    secondary:
      'bg-slate-100 hover:bg-slate-200/80 text-slate-900 border border-slate-200',
    ghost:
      'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    link:
      'text-blue-600 underline-offset-4 hover:underline p-0 h-auto font-semibold',
    success:
      'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-2xs',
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
      'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/35 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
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
