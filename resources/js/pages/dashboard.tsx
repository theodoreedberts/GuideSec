import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Award, BookOpen, Compass, Cpu, HelpCircle, ShieldCheck, Sparkles, Swords } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

interface EnrolledTrack {
    enrollment_id: string;
    status: string;
    track_id: string;
    title: string;
    category: 'red_team' | 'blue_team' | 'foundations';
    description: string;
    completed_lessons: number;
    total_lessons: number;
    progress_percent: number;
}

interface EarnedBadge {
    badge_id: string;
    name: string;
    description: string;
    awarded_at: string;
}

interface RecentAttempt {
    attempt_id: string;
    assessment_id: string;
    module_title: string;
    assessment_type: string;
    score: number;
    max_score: number;
    attempted_at: string;
}

interface DashboardProps {
    stats: {
        enrolled_tracks: number;
        completed_lessons: number;
        total_published_lessons: number;
        avg_hint_level: number;
        badges_count: number;
        published_tracks_count: number;
    };
    enrolledTracks: EnrolledTrack[];
    earnedBadges: EarnedBadge[];
    recentAttempts: RecentAttempt[];
    geminiConfigured: boolean;
    geminiModel: string;
}

function categoryBadge(category: EnrolledTrack['category']) {
    if (category === 'red_team') {
        return <Badge className="bg-red-600 text-white hover:bg-red-600">Red Team</Badge>;
    }
    if (category === 'blue_team') {
        return <Badge className="bg-blue-600 text-white hover:bg-blue-600">Blue Team</Badge>;
    }
    return <Badge variant="secondary">Foundations</Badge>;
}

export default function Dashboard({ stats, enrolledTracks, earnedBadges, recentAttempts, geminiConfigured, geminiModel }: DashboardProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard — GuideSec" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Track your cybersecurity learning progress, earned badges, and recent assessments.
                    </p>
                </div>

                {!geminiConfigured && (
                    <Alert>
                        <Cpu className="size-4" />
                        <AlertTitle>Gemini API Key belum diisi</AlertTitle>
                        <AlertDescription>
                            Tambahkan <code className="font-mono text-xs">GEMINI_API_KEY</code> di file{' '}
                            <code className="font-mono text-xs">.env</code> untuk mengaktifkan respons Socratic live dari model{' '}
                            <code className="font-mono text-xs">{geminiModel}</code>. Saat ini sistem berjalan dengan fallback Socratic hint bawaan.
                        </AlertDescription>
                    </Alert>
                )}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Enrolled Tracks</CardTitle>
                            <Compass className="text-muted-foreground size-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.enrolled_tracks}</div>
                            <p className="text-muted-foreground text-xs">of {stats.published_tracks_count} published tracks</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Completed Lessons</CardTitle>
                            <BookOpen className="text-muted-foreground size-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.completed_lessons}</div>
                            <p className="text-muted-foreground text-xs">of {stats.total_published_lessons} lessons</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Avg. Hint Dependency</CardTitle>
                            <HelpCircle className="text-muted-foreground size-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">L{stats.avg_hint_level}</div>
                            <p className="text-muted-foreground text-xs">Lower means stronger independence (0–3)</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Earned Badges</CardTitle>
                            <Award className="text-muted-foreground size-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.badges_count}</div>
                            <p className="text-muted-foreground text-xs">
                                <Link href="/badges" className="underline">
                                    View milestones
                                </Link>
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Your Active Learning Tracks</CardTitle>
                                <CardDescription>Balance Red Team offense and Blue Team defense reasoning.</CardDescription>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/tracks">Browse Tracks</Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {enrolledTracks.length === 0 ? (
                                <div className="border-border rounded-lg border border-dashed p-8 text-center">
                                    <Swords className="text-muted-foreground mx-auto mb-3 size-8" />
                                    <div className="font-medium">No tracks enrolled yet</div>
                                    <p className="text-muted-foreground mt-1 text-sm">
                                        Choose a Red Team, Blue Team, or Foundations track to start Socratic mentoring.
                                    </p>
                                    <Button className="mt-4" asChild>
                                        <Link href="/tracks">Explore Tracks</Link>
                                    </Button>
                                </div>
                            ) : (
                                enrolledTracks.map((track) => (
                                    <div key={track.enrollment_id} className="border-border rounded-lg border p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Link href={`/tracks/${track.track_id}`} className="font-semibold hover:underline">
                                                    {track.title}
                                                </Link>
                                                {categoryBadge(track.category)}
                                            </div>
                                            <span className="text-muted-foreground text-xs font-medium">
                                                {track.completed_lessons}/{track.total_lessons} lessons ({track.progress_percent}%)
                                            </span>
                                        </div>
                                        <div className="bg-muted mt-3 h-2 w-full overflow-hidden rounded-full">
                                            <div className="bg-primary h-full transition-all" style={{ width: `${track.progress_percent}%` }} />
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="size-4 text-amber-500" />
                                    <CardTitle className="text-base">AI Mentor Status</CardTitle>
                                </div>
                                <CardDescription>Server-side Gemini API Proxy</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Model</span>
                                    <span className="font-mono text-xs">{geminiModel}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">API Key</span>
                                    <Badge variant={geminiConfigured ? 'default' : 'secondary'}>
                                        {geminiConfigured ? 'Connected' : 'Fallback Mode'}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Guardrail Engine</span>
                                    <Badge variant="outline" className="gap-1">
                                        <ShieldCheck className="size-3" /> Active
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Recent Assessments</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {recentAttempts.length === 0 ? (
                                    <p className="text-muted-foreground text-sm">No assessment submissions yet.</p>
                                ) : (
                                    recentAttempts.map((attempt) => (
                                        <Link
                                            key={attempt.attempt_id}
                                            href={`/assessments/${attempt.assessment_id}`}
                                            className="hover:bg-muted/50 flex items-center justify-between rounded-md border p-2.5 text-sm transition"
                                        >
                                            <div className="min-w-0 pr-2">
                                                <div className="truncate font-medium">{attempt.module_title}</div>
                                                <div className="text-muted-foreground text-xs capitalize">
                                                    {attempt.assessment_type.replace('_', ' ')}
                                                </div>
                                            </div>
                                            <Badge variant="secondary">
                                                {attempt.score}/{attempt.max_score}
                                            </Badge>
                                        </Link>
                                    ))
                                )}
                            </CardContent>
                        </Card>

                        {earnedBadges.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Latest Badges</CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-wrap gap-2">
                                    {earnedBadges.map((b) => (
                                        <Badge key={b.badge_id} variant="secondary" className="gap-1">
                                            <Award className="size-3" />
                                            {b.name}
                                        </Badge>
                                    ))}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
