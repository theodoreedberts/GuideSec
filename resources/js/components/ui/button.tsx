import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none text-sm font-semibold tracking-[0.02em] ring-offset-background transition-[color,background-color,border-color,transform] duration-150 ease-in-out active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground hover:bg-[#630000] active:bg-[#4D0000]',
                destructive: 'bg-destructive text-destructive-foreground hover:bg-[#630000] active:bg-[#4D0000]',
                outline: 'border border-[#1B1717] bg-transparent text-foreground hover:bg-[#1B1717] hover:text-[#EDEBDD]',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-[#2E2828] active:bg-[#0D0B0B]',
                ghost: 'hover:bg-accent hover:text-accent-foreground',
                link: 'text-primary underline-offset-4 hover:text-[#630000] hover:underline',
            },
            size: {
                default: 'h-11 px-6 py-3',
                sm: 'h-9 rounded-none px-4 py-2',
                lg: 'rounded-none px-[30px] py-[15px] text-[15px]',
                icon: 'h-10 w-10 rounded-none',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = 'Button';

export { Button, buttonVariants };
