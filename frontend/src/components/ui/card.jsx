import React from 'react';
import { cn } from '@/lib/utils';

const cardVariants = {
  default: 'rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A] cf-shadow-soft',
  hairline: 'rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A]',
  sunken: 'rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]',
  elevated: 'rounded-2xl border border-[#CBD5E1] bg-white text-[#0F172A] shadow-elevated',
  flush: 'rounded-none border-0 bg-white text-[#0F172A]',
};

const cardInteractions = {
  none: '',
  interactive: 'cf-card-interactive',
  glow: 'cf-card-interactive cf-card-glow',
  feature: 'cf-card-feature',
  metric: 'cf-card-metric relative overflow-hidden',
  showcase: 'cf-card-showcase',
  pricing: 'cf-card-pricing',
  studio: 'cf-card-studio',
  admin: 'cf-card-admin',
};

const Card = React.forwardRef(({ className, variant = 'default', interaction = 'none', ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      cardVariants[variant] || cardVariants.default,
      cardInteractions[interaction] || '',
      className
    )}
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
    className={cn('font-display text-lg font-bold leading-snug tracking-tight text-[#0F172A]', className)}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-[#475569]', className)}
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
