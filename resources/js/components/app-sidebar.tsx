import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Award, Compass, FlaskConical, LayoutGrid, ShieldAlert } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const role = auth.user?.role ?? 'learner';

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

    const footerNavItems: NavItem[] = [];

    return (
        <Sidebar collapsible="offcanvas" variant="sidebar">
            <SidebarHeader className="border-sidebar-border h-16 justify-center border-b pr-14">
                <SidebarMenu>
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

            {footerNavItems.length > 0 && (
                <SidebarFooter>
                    <NavFooter items={footerNavItems} className="mt-auto" />
                </SidebarFooter>
            )}
        </Sidebar>
    );
}
