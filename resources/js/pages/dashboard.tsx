import { DashboardHeaderBanner, DashboardSection, DashboardStatCard, TeamTag } from '@/components/dashboard/dashboard-primitives';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Award, BookOpen, ClipboardCheck, Compass, Cpu, HelpCircle, ShieldCheck } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

const LEARNER_PROMPTS = [
    'Explain cybersecurity concepts.',
    'Compare Red Team and Blue Team.',
    'Create a learning plan.',
    'Analyze learning progress.',
    'Recommend the next lesson.',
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

export default function Dashboard({ stats, enrolledTracks, earnedBadges, recentAttempts, geminiConfigured, geminiModel }: DashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const displayName = auth.user?.full_name || auth.user?.name || 'Learner';
    const skillLevel = auth.user?.skill_level ?? 'beginner';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard — GuideSec" />
            <DashboardShell
                assistantContext="learner"
                geminiConfigured={geminiConfigured}
                geminiModel={geminiModel}
                assistantWelcome={`Welcome back, ${displayName}. Ask conceptual cybersecurity questions, compare Red Team and Blue Team perspectives, or review your current progress.`}
                suggestedPrompts={LEARNER_PROMPTS}
            >
                <DashboardHeaderBanner
                    eyebrow={`Learner Workspace · ${skillLevel}`}
                    title={`Welcome back, ${displayName}`}
                    subtitle="Track your balanced Red Team and Blue Team progression, hint independence, formative assessments, and milestones."
                    action={
                        <Link
                            href="/tracks"
                            className="inline-flex items-center gap-2 rounded-none bg-[#810100] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                        >
                            Explore Tracks
                            <ArrowRight className="size-3.5" />
                        </Link>
                    }
                />

                {!geminiConfigured && (
                    <div className="flex items-start gap-3 border border-[#810100]/40 bg-[#F2F0E4] p-4 text-xs text-[#1B1717]">
                        <Cpu className="mt-0.5 size-4 shrink-0 text-[#810100]" />
                        <div>
                            <div className="font-bold text-[#810100]">Gemini API Key Not Configured</div>
                            <p className="mt-0.5 text-[#1B1717]/75">
                                Set <code className="font-mono font-semibold">GEMINI_API_KEY</code> in <code className="font-mono">.env</code> to
                                enable live responses from <code className="font-mono">{geminiModel}</code>.
                            </p>
                        </div>
                    </div>
                )}

                {/* Role-Specific Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <DashboardStatCard
                        label="Enrolled Tracks"
                        value={stats.enrolled_tracks}
                        hint={`of ${stats.published_tracks_count} published tracks`}
                        icon={Compass}
                    />
                    <DashboardStatCard
                        label="Completed Lessons"
                        value={stats.completed_lessons}
                        hint={`of ${stats.total_published_lessons} published lessons`}
                        icon={BookOpen}
                    />
                    <DashboardStatCard
                        label="Avg. Hint Dependency"
                        value={`L${stats.avg_hint_level}`}
                        hint="Lower means stronger independence (0–3)"
                        icon={HelpCircle}
                        accent="brand"
                    />
                    <DashboardStatCard
                        label="Earned Badges"
                        value={stats.badges_count}
                        hint={
                            <Link href="/badges" className="font-medium text-[#810100] underline-offset-4 hover:underline">
                                View all milestones
                            </Link>
                        }
                        icon={Award}
                    />
                </div>

                {/* Primary Activity: Active Learning Tracks */}
                <DashboardSection
                    title="Active Learning Tracks"
                    description="Your enrolled Red Team, Blue Team, and Foundations tracks."
                    action={
                        <Link
                            href="/tracks"
                            className="inline-flex items-center gap-1.5 rounded-none border border-[#1B1717]/20 bg-[#EDEBDD] px-3 py-1.5 text-xs font-semibold text-[#1B1717] transition-colors hover:border-[#810100] hover:text-[#810100]"
                        >
                            Browse All
                        </Link>
                    }
                >
                    {enrolledTracks.length === 0 ? (
                        <div className="border border-dashed border-[#1B1717]/25 bg-[#EDEBDD]/60 p-8 text-center">
                            <div className="text-sm font-semibold text-[#1B1717]">No tracks enrolled yet</div>
                            <p className="mt-1 text-xs text-[#1B1717]/70">
                                Enroll in a Red Team, Blue Team, or Foundations curriculum to begin guided Socratic lessons.
                            </p>
                            <Link
                                href="/tracks"
                                className="mt-4 inline-flex items-center gap-2 rounded-none bg-[#810100] px-4 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                            >
                                Browse Learning Tracks
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {enrolledTracks.map((track) => (
                                <div
                                    key={track.enrollment_id}
                                    className="border border-[#1B1717]/15 bg-[#EDEBDD]/55 p-4 transition-colors hover:border-[#1B1717]/35"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <TeamTag category={track.category} />
                                            <Link
                                                href={`/tracks/${track.track_id}`}
                                                className="text-sm font-bold text-[#1B1717] transition-colors hover:text-[#810100]"
                                            >
                                                {track.title}
                                            </Link>
                                        </div>
                                        <span className="text-xs font-semibold text-[#1B1717]/75">
                                            {track.completed_lessons}/{track.total_lessons} lessons · {track.progress_percent}%
                                        </span>
                                    </div>
                                    <div className="mt-3 h-1.5 w-full bg-[#1B1717]/12">
                                        <div
                                            className="h-full transition-all"
                                            style={{
                                                width: `${track.progress_percent}%`,
                                                backgroundColor:
                                                    track.category === 'red_team'
                                                        ? '#B30604'
                                                        : track.category === 'blue_team'
                                                          ? '#00008B'
                                                          : '#810100',
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </DashboardSection>

                {/* Supporting Information & Insights */}
                <div className="grid gap-6 md:grid-cols-2">
                    <DashboardSection title="Recent Assessments" description="Your latest formative evaluation attempts.">
                        {recentAttempts.length === 0 ? (
                            <p className="text-xs text-[#1B1717]/65">No assessment submissions recorded yet.</p>
                        ) : (
                            <div className="divide-y divide-[#1B1717]/12 border border-[#1B1717]/12 bg-[#EDEBDD]/50">
                                {recentAttempts.map((attempt) => (
                                    <Link
                                        key={attempt.attempt_id}
                                        href={`/assessments/${attempt.assessment_id}`}
                                        className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs transition-colors hover:bg-[#EDEBDD]"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 font-semibold text-[#1B1717]">
                                                <ClipboardCheck className="size-3.5 shrink-0 text-[#810100]" />
                                                <span className="truncate">{attempt.module_title}</span>
                                            </div>
                                            <div className="mt-0.5 text-[11px] text-[#1B1717]/65 capitalize">
                                                {attempt.assessment_type.replace('_', ' ')}
                                            </div>
                                        </div>
                                        <span className="shrink-0 border border-[#1B1717]/20 bg-[#F2F0E4] px-2 py-0.5 font-mono text-xs font-bold text-[#1B1717]">
                                            {attempt.score}/{attempt.max_score}
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </DashboardSection>

                    <div className="space-y-6">
                        <DashboardSection title="AI Mentor Status" description="Server-side Gemini API proxy & ethical guardrails.">
                            <div className="space-y-2.5 text-xs">
                                <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                    <span className="text-[#1B1717]/70">Model</span>
                                    <span className="font-mono font-semibold text-[#1B1717]">{geminiModel}</span>
                                </div>
                                <div className="flex items-center justify-between border-b border-[#1B1717]/10 pb-2">
                                    <span className="text-[#1B1717]/70">API Connection</span>
                                    <span
                                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                            geminiConfigured
                                                ? 'border-[#1F5E3B]/40 bg-[#EDEBDD] text-[#1F5E3B]'
                                                : 'border-[#810100]/40 bg-[#EDEBDD] text-[#810100]'
                                        }`}
                                    >
                                        {geminiConfigured ? 'Connected' : 'Fallback Mode'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-[#1B1717]/70">Guardrail Engine</span>
                                    <span className="inline-flex items-center gap-1 border border-[#1B1717]/20 bg-[#EDEBDD] px-2 py-0.5 text-[10px] font-bold text-[#1B1717] uppercase">
                                        <ShieldCheck className="size-3 text-[#810100]" /> Active
                                    </span>
                                </div>
                            </div>
                        </DashboardSection>

                        <DashboardSection
                            title="Earned Badges"
                            description="Milestones awarded for independent and dual-track learning."
                            action={
                                <Link href="/badges" className="text-xs font-semibold text-[#810100] hover:underline">
                                    All Badges
                                </Link>
                            }
                        >
                            {earnedBadges.length === 0 ? (
                                <p className="text-xs text-[#1B1717]/65">Complete lessons and enroll across tracks to unlock badges.</p>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {earnedBadges.map((b) => (
                                        <span
                                            key={b.badge_id}
                                            className="inline-flex items-center gap-1.5 border border-[#1B1717]/20 bg-[#EDEBDD] px-2.5 py-1 text-xs font-semibold text-[#1B1717]"
                                        >
                                            <Award className="size-3.5 text-[#810100]" />
                                            {b.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </DashboardSection>
                    </div>
                </div>
            </DashboardShell>
        </AppLayout>
    );
}
