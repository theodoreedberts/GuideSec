import { DashboardHeaderBanner, DashboardSection, DashboardStatCard } from '@/components/dashboard/dashboard-primitives';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { Check, Compass, Cpu, Search, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Admin Console', href: '/admin' },
];

const ADMIN_PROMPTS = [
    'Summarize platform activity.',
    'Analyze system usage.',
    'Explain guardrail statistics.',
    'Review platform status.',
    'Interpret AI usage.',
];

interface AdminUserRow {
    user_id: string;
    full_name: string;
    email: string;
    role: 'learner' | 'instructor' | 'admin';
    skill_level: 'beginner' | 'intermediate' | 'advanced';
    created_at: string;
}

interface AdminProps {
    users: AdminUserRow[];
    system: {
        gemini_configured: boolean;
        gemini_model: string;
        total_users: number;
        total_tracks: number;
        total_tokens: number;
        total_guardrail_logs: number;
    };
}

export default function AdminIndex({ users, system }: AdminProps) {
    const { auth } = usePage<SharedData>().props;
    const displayName = auth.user?.full_name || auth.user?.name || 'Administrator';

    const [search, setSearch] = useState('');
    const [savedUserId, setSavedUserId] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, { role: AdminUserRow['role']; skill_level: AdminUserRow['skill_level'] }>>(() =>
        Object.fromEntries(users.map((u) => [u.user_id, { role: u.role, skill_level: u.skill_level }])),
    );

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                u.full_name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q) ||
                u.skill_level.toLowerCase().includes(q),
        );
    }, [users, search]);

    const roleCounts = useMemo(() => {
        return users.reduce(
            (acc, u) => {
                acc[u.role] = (acc[u.role] ?? 0) + 1;
                return acc;
            },
            { learner: 0, instructor: 0, admin: 0 } as Record<AdminUserRow['role'], number>,
        );
    }, [users]);

    const saveUser = (userId: string) => {
        const draft = drafts[userId];
        if (!draft) return;
        router.patch(`/admin/users/${userId}`, draft, {
            preserveScroll: true,
            onSuccess: () => {
                setSavedUserId(userId);
                setTimeout(() => setSavedUserId((prev) => (prev === userId ? null : prev)), 2000);
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Admin Console — GuideSec" />
            <DashboardShell
                assistantContext="admin"
                geminiConfigured={system.gemini_configured}
                geminiModel={system.gemini_model}
                assistantWelcome={`Welcome, ${displayName}. Ask the assistant to summarize platform usage, review role distribution, or interpret guardrail and Gemini token telemetry.`}
                suggestedPrompts={ADMIN_PROMPTS}
            >
                <DashboardHeaderBanner
                    eyebrow="Platform Administration"
                    title="Administrator Console"
                    subtitle="Manage user accounts, role permissions, skill levels, Gemini API connectivity, and system-wide guardrail governance."
                />

                {/* Role-Specific Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <DashboardStatCard
                        label="Total Users"
                        value={system.total_users}
                        hint={`${roleCounts.learner} learners · ${roleCounts.instructor} instructors · ${roleCounts.admin} admins`}
                        icon={Users}
                    />
                    <DashboardStatCard label="Total Tracks" value={system.total_tracks} hint="Published & draft curricula" icon={Compass} />
                    <DashboardStatCard
                        label="Gemini Token Usage"
                        value={system.total_tokens.toLocaleString()}
                        hint={`Model: ${system.gemini_model}`}
                        icon={Cpu}
                    />
                    <DashboardStatCard
                        label="Guardrail Logs"
                        value={system.total_guardrail_logs}
                        hint="Total policy interceptions"
                        icon={ShieldAlert}
                        accent="brand"
                    />
                </div>

                {/* Primary Management Section: User, Role & Skill Level Management */}
                <DashboardSection
                    title="User, Role & Skill Level Management"
                    description="Assign learner, instructor, or admin roles and proficiency tiers persisted in PostgreSQL."
                    action={
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#1B1717]/50" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Filter users..."
                                aria-label="Filter users"
                                className="h-8 w-48 rounded-none border border-[#1B1717]/20 bg-[#EDEBDD] pr-3 pl-8 text-xs text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none"
                            />
                        </div>
                    }
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-[#1B1717]/20 text-[11px] font-bold tracking-wider text-[#1B1717]/70 uppercase">
                                <tr>
                                    <th className="py-2.5 pr-4">Full Name</th>
                                    <th className="py-2.5 pr-4">Email</th>
                                    <th className="py-2.5 pr-4">Role</th>
                                    <th className="py-2.5 pr-4">Skill Level</th>
                                    <th className="py-2.5">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1B1717]/12">
                                {filteredUsers.map((u) => {
                                    const draft = drafts[u.user_id] ?? { role: u.role, skill_level: u.skill_level };
                                    const isSaved = savedUserId === u.user_id;

                                    return (
                                        <tr key={u.user_id} className="hover:bg-[#EDEBDD]/60">
                                            <td className="py-2.5 pr-4 font-semibold text-[#1B1717]">{u.full_name}</td>
                                            <td className="py-2.5 pr-4 font-mono text-[#1B1717]/75">{u.email}</td>
                                            <td className="py-2.5 pr-4">
                                                <select
                                                    aria-label={`Role for ${u.full_name}`}
                                                    value={draft.role}
                                                    onChange={(e) =>
                                                        setDrafts((prev) => ({
                                                            ...prev,
                                                            [u.user_id]: { ...draft, role: e.target.value as AdminUserRow['role'] },
                                                        }))
                                                    }
                                                    className="rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-2 py-1 text-xs text-[#1B1717] focus:border-[#810100] focus:outline-none"
                                                >
                                                    <option value="learner">learner</option>
                                                    <option value="instructor">instructor</option>
                                                    <option value="admin">admin</option>
                                                </select>
                                            </td>
                                            <td className="py-2.5 pr-4">
                                                <select
                                                    aria-label={`Skill level for ${u.full_name}`}
                                                    value={draft.skill_level}
                                                    onChange={(e) =>
                                                        setDrafts((prev) => ({
                                                            ...prev,
                                                            [u.user_id]: {
                                                                ...draft,
                                                                skill_level: e.target.value as AdminUserRow['skill_level'],
                                                            },
                                                        }))
                                                    }
                                                    className="rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-2 py-1 text-xs text-[#1B1717] focus:border-[#810100] focus:outline-none"
                                                >
                                                    <option value="beginner">beginner</option>
                                                    <option value="intermediate">intermediate</option>
                                                    <option value="advanced">advanced</option>
                                                </select>
                                            </td>
                                            <td className="py-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() => saveUser(u.user_id)}
                                                    className="inline-flex items-center gap-1 rounded-none border border-[#810100] bg-[#810100] px-3 py-1 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                                                >
                                                    {isSaved ? (
                                                        <>
                                                            <Check className="size-3" /> Saved
                                                        </>
                                                    ) : (
                                                        'Save'
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </DashboardSection>

                {/* Supporting Information: Gemini API Status & System Information */}
                <div className="grid gap-6 md:grid-cols-2">
                    <DashboardSection title="Gemini API Status" description="Server-side LLM integration health and active model.">
                        <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                <span className="text-[#1B1717]/70">Active Model</span>
                                <span className="font-mono font-semibold text-[#1B1717]">{system.gemini_model}</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                <span className="text-[#1B1717]/70">API Key Status</span>
                                <span
                                    className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                        system.gemini_configured
                                            ? 'border-[#1F5E3B]/40 bg-[#EDEBDD] text-[#1F5E3B]'
                                            : 'border-[#810100]/40 bg-[#EDEBDD] text-[#810100]'
                                    }`}
                                >
                                    {system.gemini_configured ? 'Active (Server-Isolated)' : 'Missing Key'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-[#1B1717]/70">Total Tokens Logged</span>
                                <span className="font-mono font-semibold text-[#1B1717]">{system.total_tokens.toLocaleString()}</span>
                            </div>
                        </div>
                    </DashboardSection>

                    <DashboardSection title="System Information" description="Governance summary across roles and safety controls.">
                        <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                <span className="text-[#1B1717]/70">Role Breakdown</span>
                                <span className="font-mono font-semibold text-[#1B1717]">
                                    L:{roleCounts.learner} · I:{roleCounts.instructor} · A:{roleCounts.admin}
                                </span>
                            </div>
                            <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                <span className="text-[#1B1717]/70">Guardrail Engine</span>
                                <span className="inline-flex items-center gap-1 border border-[#1B1717]/20 bg-[#EDEBDD] px-2 py-0.5 text-[10px] font-bold text-[#1B1717] uppercase">
                                    <ShieldCheck className="size-3 text-[#810100]" /> Enforced
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-[#1B1717]/70">Audited Guardrail Events</span>
                                <span className="font-mono font-semibold text-[#810100]">{system.total_guardrail_logs}</span>
                            </div>
                        </div>
                    </DashboardSection>
                </div>
            </DashboardShell>
        </AppLayout>
    );
}
