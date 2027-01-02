import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { type User } from '@/types';

const roleLabels: Record<User['role'], string> = {
    learner: 'Learner',
    instructor: 'Instructor',
    admin: 'Administrator',
};

export function UserInfo({ user, showEmail = false, showRole = false }: { user: User; showEmail?: boolean; showRole?: boolean }) {
    const getInitials = useInitials();
    const roleLabel = roleLabels[user.role] ?? user.role;

    return (
        <>
            <Avatar className="h-8 w-8 overflow-hidden rounded-none border border-[#1B1717]/20">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-none bg-[#E3E0CE] text-xs font-semibold text-[#1B1717]">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold text-[#1B1717]">{user.name}</span>
                {showEmail && <span className="truncate text-xs text-[#1B1717]/65">{user.email}</span>}
                {!showEmail && showRole && <span className="truncate text-[11px] font-medium tracking-wide text-[#810100] uppercase">{roleLabel}</span>}
            </div>
        </>
    );
}
