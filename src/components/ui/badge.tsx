import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
    {
        variants: {
            variant: {
                default: 'border-transparent bg-primary text-primary-foreground',
                secondary: 'border-transparent bg-secondary text-secondary-foreground',
                destructive: 'border-transparent bg-destructive text-destructive-foreground',
                outline: 'text-foreground',
                success: 'border-transparent bg-vetgreen-100 text-vetgreen-800 dark:bg-vetgreen-900/30 dark:text-vetgreen-400',
                warning: 'border-transparent bg-vetorange-100 text-vetorange-800 dark:bg-vetorange-900/30 dark:text-vetorange-400',
                danger: 'border-transparent bg-vetred-100 text-vetred-800 dark:bg-vetred-900/30 dark:text-vetred-400',
                info: 'border-transparent bg-vetblue-100 text-vetblue-800 dark:bg-vetblue-900/30 dark:text-vetblue-400',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    }
);

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
    return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
