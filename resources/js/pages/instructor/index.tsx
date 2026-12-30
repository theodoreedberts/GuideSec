import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Eye, EyeOff, FlaskConical, MessageSquare, ShieldAlert } from 'lucide-react';
import { FormEventHandler } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Instructor & Research', href: '/instructor' },
];

interface InstructorTrack {
    track_id: string;
    title: string;
    category: string;
    description: string;
    is_published: boolean;
    modules: Array<{
        module_id: string;
        title: string;
        difficulty: string;
        order_index: number;
        lessons_count: number;
        assessments_count: number;
    }>;
}

interface GuardrailLogRow {
    log_id: string;
    violation_type: string;
    action_taken: string;
    lesson_title: string;
    anonymized_session: string;
    excerpt: string;
    logged_at: string;
}

interface InstructorProps {
    tracks: InstructorTrack[];
    telemetry: {
        total_sessions: number;
        total_messages: number;
        total_tokens: number;
        total_guardrail_events: number;
        guardrail_breakdown: Array<{ violation_type: string; total: number }>;
        hint_distribution: Array<{ highest_hint_level: number; total: number }>;
    };
    recentGuardrailLogs: GuardrailLogRow[];
}

export default function InstructorIndex({ tracks, telemetry, recentGuardrailLogs }: InstructorProps) {
    const trackForm = useForm({
        title: '',
        category: 'red_team',
        description: '',
        is_published: true,
    });

    const submitTrack: FormEventHandler = (e) => {
        e.preventDefault();
        trackForm.post('/instructor/tracks', {
            onSuccess: () => trackForm.reset('title', 'description'),
        });
    };

    const togglePublish = (trackId: string) => {
        router.patch(`/instructor/tracks/${trackId}/publish`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Instructor & Research Telemetry — GuideSec" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <FlaskConical className="size-6" /> Instructor Studio &amp; ICAIE Research Telemetry
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Author cybersecurity tracks and audit anonymized Socratic dialogue telemetry &amp; ethical guardrail logs.
                    </p>
                </div>

                {/* Telemetry Summary Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">AI Chat Sessions</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{telemetry.total_sessions}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Chat Messages</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{telemetry.total_messages}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Gemini Tokens Consumed</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">{telemetry.total_tokens.toLocaleString()}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Guardrail Interceptions</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold text-red-600">{telemetry.total_guardrail_events}</CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Create Track Form */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Create New Track</CardTitle>
                            <CardDescription>Add a Red Team, Blue Team, or Foundations curriculum.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitTrack} className="space-y-4">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="track-title">Title</Label>
                                    <Input
                                        id="track-title"
                                        required
                                        value={trackForm.data.title}
                                        onChange={(e) => trackForm.setData('title', e.target.value)}
                                        placeholder="e.g. Threat Hunting Basics"
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="track-category">Category</Label>
                                    <select
                                        id="track-category"
                                        value={trackForm.data.category}
                                        onChange={(e) => trackForm.setData('category', e.target.value)}
                                        className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm"
                                    >
                                        <option value="red_team">Red Team</option>
                                        <option value="blue_team">Blue Team</option>
                                        <option value="foundations">Foundations</option>
                                    </select>
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="track-desc">Description</Label>
                                    <textarea
                                        id="track-desc"
                                        rows={3}
                                        required
                                        value={trackForm.data.description}
                                        onChange={(e) => trackForm.setData('description', e.target.value)}
                                        placeholder="Overview of learning outcomes..."
                                        className="border-input bg-background w-full rounded-md border p-2 text-sm"
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={trackForm.processing}>
                                    Create Track
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Existing Tracks */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">Curriculum Catalog ({tracks.length})</CardTitle>
                            <CardDescription>Toggle visibility or inspect modules per track.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {tracks.map((track) => (
                                <div key={track.track_id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold">{track.title}</span>
                                            <Badge variant="secondary" className="capitalize">
                                                {track.category.replace('_', ' ')}
                                            </Badge>
                                        </div>
                                        <div className="text-muted-foreground mt-1 text-xs">
                                            {track.modules.length} modules ·{' '}
                                            {track.modules.reduce((acc, m) => acc + m.lessons_count, 0)} lessons
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={() => togglePublish(track.track_id)}>
                                        {track.is_published ? (
                                            <>
                                                <Eye className="mr-1.5 size-3.5" /> Published
                                            </>
                                        ) : (
                                            <>
                                                <EyeOff className="mr-1.5 size-3.5" /> Draft
                                            </>
                                        )}
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Guardrail Audit Logs */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ShieldAlert className="size-4 text-red-500" /> Anonymized Guardrail Audit Logs
                        </CardTitle>
                        <CardDescription>
                            Intercepted direct-answer requests, execution requests, malicious payloads, and prompt injections.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentGuardrailLogs.length === 0 ? (
                            <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                <MessageSquare className="size-4" /> No guardrail violations recorded yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-muted-foreground border-b text-xs uppercase">
                                        <tr>
                                            <th className="py-2 pr-4">Session</th>
                                            <th className="py-2 pr-4">Violation</th>
                                            <th className="py-2 pr-4">Action</th>
                                            <th className="py-2 pr-4">Lesson</th>
                                            <th className="py-2">Excerpt</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {recentGuardrailLogs.map((log) => (
                                            <tr key={log.log_id}>
                                                <td className="py-2.5 pr-4 font-mono text-xs">{log.anonymized_session}…</td>
                                                <td className="py-2.5 pr-4">
                                                    <Badge variant="destructive" className="text-xs">
                                                        {log.violation_type}
                                                    </Badge>
                                                </td>
                                                <td className="py-2.5 pr-4 text-xs">{log.action_taken}</td>
                                                <td className="py-2.5 pr-4 text-xs">{log.lesson_title}</td>
                                                <td className="text-muted-foreground py-2.5 text-xs">{log.excerpt}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
