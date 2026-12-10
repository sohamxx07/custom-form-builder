import React from 'react';
import { cn } from '@/lib/utils';

const cardVariants = {
  default: 'rounded-2xl border border-[#29374A] bg-[#151F30] text-[#F4F7FB] shadow-card',
  hairline: 'rounded-2xl border border-[#29374A] bg-[#151F30] text-[#F4F7FB]',
  sunken: 'rounded-2xl border border-[#29374A]/70 bg-[#0B1220] text-[#F4F7FB]',
  elevated: 'rounded-2xl border border-[#29374A] bg-[#1B293B] text-[#F4F7FB] shadow-elevated',
  flush: 'rounded-none border-0 bg-[#151F30] text-[#F4F7FB]',
};

const Card = React.forwardRef(({ className, variant = 'default', ...props }, ref) => (
  <div
    ref={ref}
    className={cn(cardVariants[variant] || cardVariants.default, className)}
    {...props}
  />
));
Card.displayName = 'Card';

const Surface = React.forwardRef(({ className, variant = 'hairline', ...props }, ref) => (
  <div
    ref={ref}
    className={cn(cardVariants[variant] || cardVariants.hairline, className)}
    {...props}
  />
));
Surface.displayName = 'Surface';

const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn('font-display text-lg font-bold leading-snug tracking-tight text-[#F4F7FB]', className)}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-[#9AA9BC]', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, Surface, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
