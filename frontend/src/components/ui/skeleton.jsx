import React from 'react';
import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-[#E2E8F0]', className)}
      {...props}
    />
  );
}

export { Skeleton };
