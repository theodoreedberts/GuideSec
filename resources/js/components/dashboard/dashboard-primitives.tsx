import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface DashboardHeaderBannerProps {
    eyebrow: string;
    title: string;
    subtitle: string;
    action?: ReactNode;
}

export function DashboardHeaderBanner({ eyebrow, title, subtitle, action }: DashboardHeaderBannerProps) {
    return (
        <section className="flex flex-col justify-between gap-4 border-b border-[#1B1717]/15 pb-5 sm:flex-row sm:items-end">
            <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-[0.12em] text-[#810100] uppercase">{eyebrow}</div>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1B1717] sm:text-[28px]">{title}</h1>
                <p className="mt-1.5 max-w-2xl text-sm text-[#1B1717]/70">{subtitle}</p>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </section>
    );
}

interface DashboardStatCardProps {
    label: string;
    value: string | number;
    hint?: ReactNode;
    icon: LucideIcon;
    accent?: 'default' | 'brand' | 'red' | 'blue';
}

export function DashboardStatCard({ label, value, hint, icon: Icon, accent = 'default' }: DashboardStatCardProps) {
    const valueColor =
        accent === 'brand'
            ? 'text-[#810100]'
            : accent === 'red'
              ? 'text-[#B30604]'
              : accent === 'blue'
                ? 'text-[#00008B]'
                : 'text-[#1B1717]';

    return (
        <div className="flex flex-col justify-between rounded-none border border-[#1B1717]/15 bg-[#F2F0E4] p-4 shadow-[0_1px_2px_rgba(27,23,23,0.04)] transition-colors hover:border-[#1B1717]/30">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-[#1B1717]/70 uppercase">{label}</span>
                <Icon className="size-4 shrink-0 text-[#1B1717]/55" />
            </div>
            <div className={cn('mt-3 text-2xl font-bold tracking-tight', valueColor)}>{value}</div>
            {hint && <div className="mt-1 text-xs text-[#1B1717]/65">{hint}</div>}
        </div>
    );
}

interface DashboardSectionProps {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function DashboardSection({ title, description, action, children, className }: DashboardSectionProps) {
    return (
        <section className={cn('rounded-none border border-[#1B1717]/15 bg-[#F2F0E4] shadow-[0_1px_2px_rgba(27,23,23,0.04)]', className)}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1B1717]/12 px-5 py-4">
                <div className="min-w-0">
                    <h2 className="text-sm font-bold tracking-tight text-[#1B1717]">{title}</h2>
                    {description && <p className="mt-0.5 text-xs text-[#1B1717]/65">{description}</p>}
                </div>
                {action && <div className="shrink-0">{action}</div>}
            </div>
            <div className="p-5">{children}</div>
        </section>
    );
}

export function TeamTag({ category }: { category: string }) {
    if (category === 'red_team') {
        return (
            <span className="inline-flex items-center rounded-none border border-[#B30604] bg-[#B30604] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#EDEBDD] uppercase">
                Red Team
            </span>
        );
    }

    if (category === 'blue_team') {
        return (
            <span className="inline-flex items-center rounded-none border border-[#00008B] bg-[#00008B] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#EDEBDD] uppercase">
                Blue Team
            </span>
        );
    }

    return (
        <span className="inline-flex items-center rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#1B1717] uppercase">
            Foundations
        </span>
    );
}
