import { NavMain } from '@/components/nav-main';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Award, Compass, FlaskConical, LayoutGrid, MessageSquare, Settings, ShieldAlert } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { props, url } = usePage<SharedData>();
    const role = props.auth.user?.role ?? 'learner';

    const assistantHref = url.startsWith('/instructor')
        ? '/instructor#ai-assistant'
        : url.startsWith('/admin')
          ? '/admin#ai-assistant'
          : '/dashboard#ai-assistant';

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            url: '/dashboard',
            icon: LayoutGrid,
        },
        {
            title: 'Learning Tracks',
            url: '/tracks',
            icon: Compass,
        },
        {
            title: 'Badges',
            url: '/badges',
            icon: Award,
        },
    ];

    if (role === 'instructor' || role === 'admin') {
        mainNavItems.push({
            title: 'Instructor & Research',
            url: '/instructor',
            icon: FlaskConical,
        });
    }

    if (role === 'admin') {
        mainNavItems.push({
            title: 'Admin Console',
            url: '/admin',
            icon: ShieldAlert,
        });
    }

    mainNavItems.push(
        {
            title: 'AI Assistant',
            url: assistantHref,
            icon: MessageSquare,
        },
        {
            title: 'Profile & Settings',
            url: '/settings/profile',
            icon: Settings,
        },
    );

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="border-sidebar-border h-16 justify-center border-b pr-14 group-data-[collapsible=icon]:pr-0">
                <SidebarMenu className="group-data-[collapsible=icon]:hidden">
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="pt-2">
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter className="border-sidebar-border border-t px-4 py-3 group-data-[collapsible=icon]:hidden">
                <div className="text-[11px] font-medium tracking-wide text-[#1B1717]/60 uppercase">GuideSec · {role}</div>
            </SidebarFooter>
        </Sidebar>
    );
}
