import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { UserMenuContent } from '@/components/user-menu-content';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';

export function NavUser() {
    const { auth } = usePage<SharedData>().props;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    className="group text-foreground hover:border-foreground/25 hover:bg-accent hover:text-foreground focus-visible:outline-primary data-[state=open]:border-foreground data-[state=open]:bg-accent flex h-10 items-center gap-2 rounded-none border border-transparent px-2.5 py-1.5 transition-[background-color,border-color,color] duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                    <UserInfo user={auth.user} showRole />
                    <ChevronDown className="text-muted-foreground ml-1 size-4 shrink-0 transition-transform duration-200 ease-in-out group-data-[state=open]:rotate-180" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="border-foreground bg-popover text-popover-foreground z-50 min-w-56 rounded-none border-[1.5px] p-1 shadow-[4px_4px_0px_rgba(27,23,23,0.20)] duration-200 ease-in-out"
                align="end"
                side="bottom"
                sideOffset={8}
            >
                <UserMenuContent user={auth.user} />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
