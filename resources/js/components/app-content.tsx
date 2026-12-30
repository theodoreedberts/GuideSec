import { SidebarInset } from '@/components/ui/sidebar';
import { usePage } from '@inertiajs/react';
import * as React from 'react';

interface AppContentProps extends React.ComponentProps<'div'> {
    variant?: 'header' | 'sidebar';
}

export function AppContent({ variant = 'header', children, ...props }: AppContentProps) {
    const { url } = usePage();
    const pageKey = url.split('?')[0];

    if (variant === 'sidebar') {
        return (
            <SidebarInset {...props}>
                <div key={pageKey} className="guidesec-page-enter flex flex-1 flex-col">
                    {children}
                </div>
            </SidebarInset>
        );
    }

    return (
        <main className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-4 rounded-none" {...props}>
            <div key={pageKey} className="guidesec-page-enter flex flex-1 flex-col gap-4">
                {children}
            </div>
        </main>
    );
}
