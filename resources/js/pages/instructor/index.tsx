import { DashboardHeaderBanner, DashboardSection, DashboardStatCard, TeamTag } from '@/components/dashboard/dashboard-primitives';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Activity, Cpu, Eye, EyeOff, MessageSquare, ShieldAlert } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Instructor & Research', href: '/instructor' },
];

const INSTRUCTOR_PROMPTS = [
    'Help create learning materials.',
    'Generate lesson ideas.',
    'Analyze hint dependency.',
    'Explain guardrail telemetry.',
    'Summarize learning activity.',
];

interface InstructorModule {
    module_id: string;
    title: string;
    difficulty: string;
    order_index: number;
    lessons_count: number;
    assessments_count: number;
}

interface InstructorTrack {
    track_id: string;
    title: string;
    category: string;
    description: string;
    is_published: boolean;
    modules: InstructorModule[];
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
    geminiConfigured: boolean;
    geminiModel: string;
}

type AuthoringTab = 'track' | 'module' | 'lesson' | 'assessment';

export default function InstructorIndex({ tracks, telemetry, recentGuardrailLogs, geminiConfigured, geminiModel }: InstructorProps) {
    const { auth } = usePage<SharedData>().props;
    const displayName = auth.user?.full_name || auth.user?.name || 'Instructor';

    const allModules = tracks.flatMap((t) =>
        t.modules.map((m) => ({
            ...m,
            track_title: t.title,
        })),
    );

    const [activeTab, setActiveTab] = useState<AuthoringTab>('track');
    const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.track_id ?? '');
    const [selectedModuleId, setSelectedModuleId] = useState<string>(allModules[0]?.module_id ?? '');

    const trackForm = useForm({
        title: '',
        category: 'red_team',
        description: '',
        is_published: true,
    });

    const moduleForm = useForm({
        title: '',
        difficulty: 'beginner',
        learning_objectives: '',
    });

    const lessonForm = useForm({
        title: '',
        lesson_type: 'concept',
        content_markdown: '',
        hint_level_1: '',
        hint_level_2: '',
        hint_level_3: '',
    });

    const assessmentForm = useForm({
        assessment_type: 'short_analysis',
        question_prompt: '',
        expected_criteria: '',
        max_score: 100,
    });

    const submitTrack: FormEventHandler = (e) => {
        e.preventDefault();
        trackForm.post('/instructor/tracks', {
            preserveScroll: true,
            onSuccess: () => trackForm.reset('title', 'description'),
        });
    };

    const submitModule: FormEventHandler = (e) => {
        e.preventDefault();
        if (!selectedTrackId) return;
        moduleForm.post(`/instructor/tracks/${selectedTrackId}/modules`, {
            preserveScroll: true,
            onSuccess: () => moduleForm.reset('title', 'learning_objectives'),
        });
    };

    const submitLesson: FormEventHandler = (e) => {
        e.preventDefault();
        if (!selectedModuleId) return;
        lessonForm.post(`/instructor/modules/${selectedModuleId}/lessons`, {
            preserveScroll: true,
            onSuccess: () => lessonForm.reset('title', 'content_markdown', 'hint_level_1', 'hint_level_2', 'hint_level_3'),
        });
    };

    const submitAssessment: FormEventHandler = (e) => {
        e.preventDefault();
        if (!selectedModuleId) return;
        assessmentForm.post(`/instructor/modules/${selectedModuleId}/assessments`, {
            preserveScroll: true,
            onSuccess: () => assessmentForm.reset('question_prompt', 'expected_criteria'),
        });
    };

    const togglePublish = (trackId: string) => {
        router.patch(`/instructor/tracks/${trackId}/publish`, {}, { preserveScroll: true });
    };

    const maxHintCount = Math.max(1, ...telemetry.hint_distribution.map((h) => Number(h.total)));

    const fieldClass =
        'w-full rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-3 py-2 text-xs text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Instructor & Research — GuideSec" />
            <DashboardShell
                assistantContext="instructor"
                geminiConfigured={geminiConfigured}
                geminiModel={geminiModel}
                assistantWelcome={`Welcome, ${displayName}. Use the assistant to author Socratic lessons, craft tiered Level 1–3 hints, or interpret ICAIE research telemetry.`}
                suggestedPrompts={INSTRUCTOR_PROMPTS}
            >
                <DashboardHeaderBanner
                    eyebrow="Instructor Studio · ICAIE Research"
                    title="Curriculum Management & Telemetry"
                    subtitle="Author Red Team, Blue Team, and Foundations curricula while monitoring anonymized Socratic hint dependency and guardrail events."
                />

                {/* Role-Specific Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <DashboardStatCard label="AI Chat Sessions" value={telemetry.total_sessions} hint="Active & archived sessions" icon={Activity} />
                    <DashboardStatCard
                        label="Total Chat Messages"
                        value={telemetry.total_messages}
                        hint="Learner & mentor turns"
                        icon={MessageSquare}
                    />
                    <DashboardStatCard
                        label="Gemini Tokens Consumed"
                        value={telemetry.total_tokens.toLocaleString()}
                        hint={`Model: ${geminiModel}`}
                        icon={Cpu}
                    />
                    <DashboardStatCard
                        label="Guardrail Interceptions"
                        value={telemetry.total_guardrail_events}
                        hint="Audited policy redirects"
                        icon={ShieldAlert}
                        accent="brand"
                    />
                </div>

                {/* Primary Management Section: Track Catalog & Curriculum Authoring */}
                <div className="grid gap-6 lg:grid-cols-12">
                    <DashboardSection
                        title="Curriculum Authoring"
                        description="Create tracks, modules, lessons, and assessments."
                        className="lg:col-span-5"
                    >
                        <div className="mb-4 grid grid-cols-4 border border-[#1B1717]/20 bg-[#EDEBDD]">
                            {(['track', 'module', 'lesson', 'assessment'] as AuthoringTab[]).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-2 py-2 text-[11px] font-bold tracking-wide uppercase transition-colors ${
                                        activeTab === tab ? 'bg-[#810100] text-[#EDEBDD]' : 'text-[#1B1717]/75 hover:text-[#810100]'
                                    }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        {activeTab === 'track' && (
                            <form onSubmit={submitTrack} className="space-y-3">
                                <div>
                                    <label htmlFor="track-title" className="mb-1 block text-xs font-semibold">
                                        Track Title
                                    </label>
                                    <input
                                        id="track-title"
                                        required
                                        value={trackForm.data.title}
                                        onChange={(e) => trackForm.setData('title', e.target.value)}
                                        placeholder="e.g. Threat Hunting Fundamentals"
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="track-category" className="mb-1 block text-xs font-semibold">
                                        Category
                                    </label>
                                    <select
                                        id="track-category"
                                        value={trackForm.data.category}
                                        onChange={(e) => trackForm.setData('category', e.target.value)}
                                        className={fieldClass}
                                    >
                                        <option value="red_team">Red Team</option>
                                        <option value="blue_team">Blue Team</option>
                                        <option value="foundations">Foundations</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="track-desc" className="mb-1 block text-xs font-semibold">
                                        Description
                                    </label>
                                    <textarea
                                        id="track-desc"
                                        rows={3}
                                        required
                                        value={trackForm.data.description}
                                        onChange={(e) => trackForm.setData('description', e.target.value)}
                                        placeholder="Overview of track objectives..."
                                        className={fieldClass}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={trackForm.processing}
                                    className="w-full rounded-none bg-[#810100] px-4 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-50"
                                >
                                    Create Track
                                </button>
                            </form>
                        )}

                        {activeTab === 'module' && (
                            <form onSubmit={submitModule} className="space-y-3">
                                <div>
                                    <label htmlFor="module-track" className="mb-1 block text-xs font-semibold">
                                        Parent Track
                                    </label>
                                    <select
                                        id="module-track"
                                        value={selectedTrackId}
                                        onChange={(e) => setSelectedTrackId(e.target.value)}
                                        className={fieldClass}
                                    >
                                        {tracks.map((t) => (
                                            <option key={t.track_id} value={t.track_id}>
                                                {t.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="module-title" className="mb-1 block text-xs font-semibold">
                                        Module Title
                                    </label>
                                    <input
                                        id="module-title"
                                        required
                                        value={moduleForm.data.title}
                                        onChange={(e) => moduleForm.setData('title', e.target.value)}
                                        placeholder="e.g. SIEM Log Correlation"
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="module-diff" className="mb-1 block text-xs font-semibold">
                                        Difficulty
                                    </label>
                                    <select
                                        id="module-diff"
                                        value={moduleForm.data.difficulty}
                                        onChange={(e) => moduleForm.setData('difficulty', e.target.value)}
                                        className={fieldClass}
                                    >
                                        <option value="beginner">Beginner</option>
                                        <option value="intermediate">Intermediate</option>
                                        <option value="advanced">Advanced</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="module-obj" className="mb-1 block text-xs font-semibold">
                                        Learning Objectives
                                    </label>
                                    <textarea
                                        id="module-obj"
                                        rows={2}
                                        required
                                        value={moduleForm.data.learning_objectives}
                                        onChange={(e) => moduleForm.setData('learning_objectives', e.target.value)}
                                        placeholder="Pedagogical goals for AI Mentor context..."
                                        className={fieldClass}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={moduleForm.processing || !selectedTrackId}
                                    className="w-full rounded-none bg-[#810100] px-4 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-50"
                                >
                                    Add Module
                                </button>
                            </form>
                        )}

                        {activeTab === 'lesson' && (
                            <form onSubmit={submitLesson} className="space-y-2.5">
                                <div>
                                    <label htmlFor="lesson-module" className="mb-1 block text-xs font-semibold">
                                        Parent Module
                                    </label>
                                    <select
                                        id="lesson-module"
                                        value={selectedModuleId}
                                        onChange={(e) => setSelectedModuleId(e.target.value)}
                                        className={fieldClass}
                                    >
                                        {allModules.map((m) => (
                                            <option key={m.module_id} value={m.module_id}>
                                                {m.title} ({m.track_title})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        required
                                        value={lessonForm.data.title}
                                        onChange={(e) => lessonForm.setData('title', e.target.value)}
                                        placeholder="Lesson title"
                                        className={fieldClass}
                                    />
                                    <select
                                        value={lessonForm.data.lesson_type}
                                        onChange={(e) => lessonForm.setData('lesson_type', e.target.value)}
                                        className={fieldClass}
                                    >
                                        <option value="concept">Concept</option>
                                        <option value="scenario_analysis">Scenario Analysis</option>
                                        <option value="log_review">Log Review</option>
                                        <option value="code_audit">Code Audit</option>
                                    </select>
                                </div>
                                <textarea
                                    rows={2}
                                    required
                                    value={lessonForm.data.content_markdown}
                                    onChange={(e) => lessonForm.setData('content_markdown', e.target.value)}
                                    placeholder="Lesson content (Markdown, logs, or code)..."
                                    className={fieldClass}
                                />
                                <input
                                    required
                                    value={lessonForm.data.hint_level_1}
                                    onChange={(e) => lessonForm.setData('hint_level_1', e.target.value)}
                                    placeholder="Hint Level 1 (Socratic Nudge)"
                                    className={fieldClass}
                                />
                                <input
                                    required
                                    value={lessonForm.data.hint_level_2}
                                    onChange={(e) => lessonForm.setData('hint_level_2', e.target.value)}
                                    placeholder="Hint Level 2 (Conceptual Direction)"
                                    className={fieldClass}
                                />
                                <input
                                    required
                                    value={lessonForm.data.hint_level_3}
                                    onChange={(e) => lessonForm.setData('hint_level_3', e.target.value)}
                                    placeholder="Hint Level 3 (Structured Breakdown)"
                                    className={fieldClass}
                                />
                                <button
                                    type="submit"
                                    disabled={lessonForm.processing || !selectedModuleId}
                                    className="w-full rounded-none bg-[#810100] px-4 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-50"
                                >
                                    Add Lesson
                                </button>
                            </form>
                        )}

                        {activeTab === 'assessment' && (
                            <form onSubmit={submitAssessment} className="space-y-3">
                                <div>
                                    <label htmlFor="assess-module" className="mb-1 block text-xs font-semibold">
                                        Parent Module
                                    </label>
                                    <select
                                        id="assess-module"
                                        value={selectedModuleId}
                                        onChange={(e) => setSelectedModuleId(e.target.value)}
                                        className={fieldClass}
                                    >
                                        {allModules.map((m) => (
                                            <option key={m.module_id} value={m.module_id}>
                                                {m.title} ({m.track_title})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <select
                                        value={assessmentForm.data.assessment_type}
                                        onChange={(e) => assessmentForm.setData('assessment_type', e.target.value)}
                                        className={fieldClass}
                                    >
                                        <option value="short_analysis">Short Analysis</option>
                                        <option value="mitigation_design">Mitigation Design</option>
                                        <option value="multiple_choice">Multiple Choice</option>
                                    </select>
                                    <input
                                        type="number"
                                        min={10}
                                        max={1000}
                                        required
                                        value={assessmentForm.data.max_score}
                                        onChange={(e) => assessmentForm.setData('max_score', Number(e.target.value))}
                                        className={fieldClass}
                                    />
                                </div>
                                <textarea
                                    rows={2}
                                    required
                                    value={assessmentForm.data.question_prompt}
                                    onChange={(e) => assessmentForm.setData('question_prompt', e.target.value)}
                                    placeholder="Assessment scenario question..."
                                    className={fieldClass}
                                />
                                <textarea
                                    rows={2}
                                    required
                                    value={assessmentForm.data.expected_criteria}
                                    onChange={(e) => assessmentForm.setData('expected_criteria', e.target.value)}
                                    placeholder="Confidential grading rubric (never exposed to AI chat)..."
                                    className={fieldClass}
                                />
                                <button
                                    type="submit"
                                    disabled={assessmentForm.processing || !selectedModuleId}
                                    className="w-full rounded-none bg-[#810100] px-4 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-50"
                                >
                                    Add Assessment
                                </button>
                            </form>
                        )}
                    </DashboardSection>

                    <DashboardSection
                        title={`Learning Track Management (${tracks.length})`}
                        description="Publish or hide tracks and inspect module, lesson, and assessment counts."
                        className="lg:col-span-7"
                    >
                        <div className="space-y-3">
                            {tracks.map((track) => {
                                const lessonsTotal = track.modules.reduce((acc, m) => acc + m.lessons_count, 0);
                                const assessmentsTotal = track.modules.reduce((acc, m) => acc + m.assessments_count, 0);

                                return (
                                    <div key={track.track_id} className="border border-[#1B1717]/15 bg-[#EDEBDD]/55 p-4">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <TeamTag category={track.category} />
                                                    <span className="text-sm font-bold text-[#1B1717]">{track.title}</span>
                                                </div>
                                                <div className="mt-1.5 text-xs text-[#1B1717]/65">
                                                    {track.modules.length} modules · {lessonsTotal} lessons · {assessmentsTotal} assessments
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => togglePublish(track.track_id)}
                                                className={`inline-flex items-center gap-1.5 rounded-none border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                    track.is_published
                                                        ? 'border-[#1B1717]/25 bg-[#F2F0E4] text-[#1B1717] hover:border-[#810100]'
                                                        : 'border-[#810100]/40 bg-[#EDEBDD] text-[#810100] hover:bg-[#810100] hover:text-[#EDEBDD]'
                                                }`}
                                            >
                                                {track.is_published ? (
                                                    <>
                                                        <Eye className="size-3.5" /> Published
                                                    </>
                                                ) : (
                                                    <>
                                                        <EyeOff className="size-3.5" /> Draft
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </DashboardSection>
                </div>

                {/* Research Telemetry: Hint Distribution & Guardrail Breakdown */}
                <div className="grid gap-6 md:grid-cols-2">
                    <DashboardSection title="Hint Dependency Distribution" description="Highest hint level requested per learner-lesson record.">
                        {telemetry.hint_distribution.length === 0 ? (
                            <p className="text-xs text-[#1B1717]/65">No lesson progress telemetry recorded yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {telemetry.hint_distribution.map((item) => {
                                    const pct = Math.round((Number(item.total) / maxHintCount) * 100);
                                    return (
                                        <div key={item.highest_hint_level} className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span className="font-semibold text-[#1B1717]">Hint Level {item.highest_hint_level}</span>
                                                <span className="font-mono text-[#1B1717]/75">{item.total} records</span>
                                            </div>
                                            <div className="h-2 w-full bg-[#1B1717]/12">
                                                <div className="h-full bg-[#810100]" style={{ width: `${pct}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </DashboardSection>

                    <DashboardSection title="Guardrail Violation Breakdown" description="Categorized pedagogical & ethical policy interceptions.">
                        {telemetry.guardrail_breakdown.length === 0 ? (
                            <p className="text-xs text-[#1B1717]/65">No guardrail interceptions recorded yet.</p>
                        ) : (
                            <div className="divide-y divide-[#1B1717]/12 border border-[#1B1717]/12 bg-[#EDEBDD]/50">
                                {telemetry.guardrail_breakdown.map((row) => (
                                    <div key={row.violation_type} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                                        <span className="font-mono font-semibold text-[#1B1717]">{row.violation_type}</span>
                                        <span className="border border-[#810100]/30 bg-[#F2F0E4] px-2 py-0.5 font-mono font-bold text-[#810100]">
                                            {row.total}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </DashboardSection>
                </div>

                {/* Recent Guardrail Audit Logs */}
                <DashboardSection
                    title="Recent Guardrail Audit Logs"
                    description="Anonymized audit trail of intercepted direct-answer, execution, malicious-payload, and prompt-injection requests."
                >
                    {recentGuardrailLogs.length === 0 ? (
                        <p className="text-xs text-[#1B1717]/65">No guardrail violations recorded yet.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#1B1717]/20 text-[11px] font-bold tracking-wider text-[#1B1717]/70 uppercase">
                                    <tr>
                                        <th className="py-2.5 pr-4">Session</th>
                                        <th className="py-2.5 pr-4">Violation</th>
                                        <th className="py-2.5 pr-4">Action</th>
                                        <th className="py-2.5 pr-4">Lesson</th>
                                        <th className="py-2.5">Excerpt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1B1717]/12">
                                    {recentGuardrailLogs.map((log) => (
                                        <tr key={log.log_id} className="hover:bg-[#EDEBDD]/60">
                                            <td className="py-2.5 pr-4 font-mono text-[#1B1717]/80">{log.anonymized_session}…</td>
                                            <td className="py-2.5 pr-4">
                                                <span className="inline-block border border-[#810100] bg-[#810100] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#EDEBDD]">
                                                    {log.violation_type}
                                                </span>
                                            </td>
                                            <td className="py-2.5 pr-4 text-[#1B1717]/80">{log.action_taken}</td>
                                            <td className="py-2.5 pr-4 font-medium text-[#1B1717]">{log.lesson_title}</td>
                                            <td className="py-2.5 text-[#1B1717]/70">{log.excerpt}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </DashboardSection>
            </DashboardShell>
        </AppLayout>
    );
}
