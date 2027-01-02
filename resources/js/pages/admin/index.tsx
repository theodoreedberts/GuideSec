import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Admin Console', href: '/admin' },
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
    const [drafts, setDrafts] = useState<Record<string, { role: AdminUserRow['role']; skill_level: AdminUserRow['skill_level'] }>>(() =>
        Object.fromEntries(users.map((u) => [u.user_id, { role: u.role, skill_level: u.skill_level }])),
    );

    const saveUser = (userId: string) => {
        const draft = drafts[userId];
        if (!draft) return;
        router.patch(`/admin/users/${userId}`, draft, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Admin Console — GuideSec" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="text-center">
                    <h1 className="flex items-center justify-center gap-2 text-2xl font-bold tracking-tight">
                        <ShieldAlert className="size-6" /> Administrator Console
                    </h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Manage platform accounts, role permissions, and monitor Gemini API &amp; guardrail governance.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Gemini API</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="font-mono text-xs">{system.gemini_model}</span>
                            <Badge variant={system.gemini_configured ? 'default' : 'secondary'}>
                                {system.gemini_configured ? 'Active' : 'Missing Key'}
                            </Badge>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{system.total_users}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Tokens Logged</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{system.total_tokens.toLocaleString()}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Guardrail Events</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{system.total_guardrail_logs}</CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">User &amp; Role Management</CardTitle>
                        <CardDescription>Assign learner, instructor, or admin roles stored in PostgreSQL.</CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="text-muted-foreground border-b text-xs uppercase">
                                <tr>
                                    <th className="py-2 pr-4">Full Name</th>
                                    <th className="py-2 pr-4">Email</th>
                                    <th className="py-2 pr-4">Role</th>
                                    <th className="py-2 pr-4">Skill Level</th>
                                    <th className="py-2">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {users.map((u) => {
                                    const draft = drafts[u.user_id] ?? { role: u.role, skill_level: u.skill_level };
                                    return (
                                        <tr key={u.user_id}>
                                            <td className="py-2.5 pr-4 font-medium">{u.full_name}</td>
                                            <td className="text-muted-foreground py-2.5 pr-4 font-mono text-xs">{u.email}</td>
                                            <td className="py-2.5 pr-4">
                                                <select
                                                    value={draft.role}
                                                    onChange={(e) =>
                                                        setDrafts((prev) => ({
                                                            ...prev,
                                                            [u.user_id]: { ...draft, role: e.target.value as AdminUserRow['role'] },
                                                        }))
                                                    }
                                                    className="border-input bg-background rounded border px-2 py-1 text-xs"
                                                >
                                                    <option value="learner">learner</option>
                                                    <option value="instructor">instructor</option>
                                                    <option value="admin">admin</option>
                                                </select>
                                            </td>
                                            <td className="py-2.5 pr-4">
                                                <select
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
                                                    className="border-input bg-background rounded border px-2 py-1 text-xs"
                                                >
                                                    <option value="beginner">beginner</option>
                                                    <option value="intermediate">intermediate</option>
                                                    <option value="advanced">advanced</option>
                                                </select>
                                            </td>
                                            <td className="py-2.5">
                                                <Button size="sm" variant="outline" onClick={() => saveUser(u.user_id)}>
                                                    Save
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
