'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D86928] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#D86928] text-white hover:bg-[#E57838] shadow-lg shadow-[#D86928]/25',
        ivory:
          'bg-[#F4EFE6] text-[#100D0A] hover:bg-white',
        glass:
          'bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F4EFE6] backdrop-blur-md',
        outline:
          'border border-white/15 bg-transparent text-[#F4EFE6] hover:bg-white/10',
        ghost:
          'bg-transparent text-[#B6ABA0] hover:bg-white/[0.06] hover:text-[#F4EFE6]',
        destructive:
          'bg-[#B9382C] text-[#F4EFE6] hover:bg-[#CF4436]',
      },
      size: {
        default: 'px-5 py-2.5',
        sm: 'px-3.5 py-1.5 text-[11px]',
        lg: 'px-6 py-3 text-xs uppercase tracking-widest',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
