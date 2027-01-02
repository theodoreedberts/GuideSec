import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Bot, CheckCircle2, ClipboardCheck, LoaderCircle, RotateCcw, Send, ShieldAlert, Sparkles, User as UserIcon } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';

interface ChatMessageItem {
    message_id: string;
    sender_type: 'user' | 'ai_mentor';
    message_text: string;
    hint_level_used: number | null;
    token_count: number;
    created_at: string;
    guardrail_violation: string | null;
}

interface LessonShowProps {
    lesson: {
        lesson_id: string;
        title: string;
        content_markdown: string;
        lesson_type: string;
        order_index: number;
        module: {
            module_id: string;
            title: string;
            difficulty: string;
            learning_objectives: string;
            track_id: string;
            track_title: string;
            track_category: string;
            assessments: Array<{ assessment_id: string; assessment_type: string }>;
        };
    };
    progress: {
        status: string;
        highest_hint_level: number;
        completed_at: string | null;
    };
    sessionId: string;
    initialMessages: ChatMessageItem[];
    geminiConfigured: boolean;
    geminiModel: string;
}

function getCsrfHeaders(): Record<string, string> {
    const cookieMatch = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    if (cookieMatch) {
        return {
            'X-XSRF-TOKEN': decodeURIComponent(cookieMatch[1]),
        };
    }

    const meta = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (meta) {
        return {
            'X-CSRF-TOKEN': meta,
        };
    }

    return {};
}

export default function LessonShow({
    lesson,
    progress,
    sessionId: initialSessionId,
    initialMessages,
    geminiConfigured,
    geminiModel,
}: LessonShowProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Tracks', href: '/tracks' },
        { title: lesson.module.track_title, href: `/tracks/${lesson.module.track_id}` },
        { title: lesson.title, href: `/lessons/${lesson.lesson_id}` },
    ];

    const [sessionId, setSessionId] = useState(initialSessionId);
    const [messages, setMessages] = useState<ChatMessageItem[]>(initialMessages);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [highestHint, setHighestHint] = useState(progress.highest_hint_level);
    const [guardrailAlert, setGuardrailAlert] = useState<string | null>(null);
    const [errorText, setErrorText] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement>(null);

    const sendMessage = async (text: string, hintLevel: number | null = null) => {
        if (!text.trim() || sending) return;
        setSending(true);
        setErrorText(null);
        setGuardrailAlert(null);

        try {
            const response = await fetch(`/lessons/${lesson.lesson_id}/mentor/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...getCsrfHeaders(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    message: text.trim(),
                    hint_level: hintLevel,
                    session_id: sessionId,
                }),
            });

            if (!response.ok) {
                throw new Error(`Request failed (${response.status})`);
            }

            const data = await response.json();
            setSessionId(data.session_id);
            setMessages((prev) => [...prev, data.user_message, data.ai_message]);
            setHighestHint(data.highest_hint_level ?? highestHint);
            setInput('');

            if (data.guardrail_triggered && data.violation_type) {
                setGuardrailAlert(`Guardrail triggered (${data.violation_type.replaceAll('_', ' ')}) — logged for ethical & pedagogical audit.`);
            }

            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
        } catch (err) {
            setErrorText(err instanceof Error ? err.message : 'Failed to contact AI Mentor.');
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        void sendMessage(input, null);
    };

    const requestHint = (level: 1 | 2 | 3) => {
        const prompts: Record<1 | 2 | 3, string> = {
            1: 'I need a Level 1 Socratic nudge to start analyzing this lesson.',
            2: 'I need a Level 2 conceptual direction on what security principle applies here.',
            3: 'I am still stuck—please provide a Level 3 structured analytical breakdown without giving the final answer.',
        };
        void sendMessage(prompts[level], level);
    };

    const resetSession = async () => {
        const response = await fetch(`/lessons/${lesson.lesson_id}/mentor/reset`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
        });
        if (response.ok) {
            const data = await response.json();
            setSessionId(data.session_id);
            setMessages([]);
            setGuardrailAlert(null);
        }
    };

    const markComplete = () => {
        router.post(`/lessons/${lesson.lesson_id}/complete`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${lesson.title} — GuideSec`} />
            <div className="grid flex-1 gap-6 p-4 md:p-6 lg:grid-cols-12">
                {/* Left Column: Lesson Content */}
                <div className="space-y-4 lg:col-span-7">
                    <Card>
                        <CardHeader>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="secondary" className="capitalize">
                                        {lesson.lesson_type.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="outline" className="capitalize">
                                        {lesson.module.difficulty}
                                    </Badge>
                                    {progress.status === 'completed' && (
                                        <Badge className="gap-1 bg-emerald-600 text-white hover:bg-emerald-600">
                                            <CheckCircle2 className="size-3" /> Completed
                                        </Badge>
                                    )}
                                </div>
                                {progress.status !== 'completed' && (
                                    <Button size="sm" onClick={markComplete}>
                                        <CheckCircle2 className="mr-1.5 size-4" /> Mark Completed
                                    </Button>
                                )}
                            </div>
                            <CardTitle className="mt-2 text-xl">{lesson.title}</CardTitle>
                            <CardDescription>
                                <strong>Learning Objectives:</strong> {lesson.module.learning_objectives}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="bg-muted/30 rounded-lg border p-4">
                                <pre className="font-sans text-sm leading-relaxed whitespace-pre-wrap">{lesson.content_markdown}</pre>
                            </div>

                            {lesson.module.assessments.length > 0 && (
                                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-4">
                                    <div className="flex items-center gap-2 text-sm">
                                        <ClipboardCheck className="text-primary size-4" />
                                        <span>Ready to verify your understanding of this module?</span>
                                    </div>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={`/assessments/${lesson.module.assessments[0].assessment_id}`}>Take Module Assessment</Link>
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Socratic AI Mentor */}
                <div className="flex flex-col lg:col-span-5">
                    <Card className="flex h-[78vh] flex-col">
                        <CardHeader className="border-b pb-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="size-5 text-amber-500" />
                                    <div>
                                        <CardTitle className="text-base">Socratic AI Mentor</CardTitle>
                                        <CardDescription className="text-xs">
                                            Guide, Don&apos;t Execute · {geminiConfigured ? geminiModel : 'Curated Fallback'} · Max Hint: L
                                            {highestHint}
                                        </CardDescription>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" title="Start new session" onClick={resetSession}>
                                    <RotateCcw className="size-4" />
                                </Button>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-1.5">
                                <Button size="sm" variant="outline" disabled={sending} onClick={() => requestHint(1)} className="h-7 text-xs">
                                    Hint L1: Nudge
                                </Button>
                                <Button size="sm" variant="outline" disabled={sending} onClick={() => requestHint(2)} className="h-7 text-xs">
                                    Hint L2: Direction
                                </Button>
                                <Button size="sm" variant="outline" disabled={sending} onClick={() => requestHint(3)} className="h-7 text-xs">
                                    Hint L3: Breakdown
                                </Button>
                            </div>
                        </CardHeader>

                        <CardContent className="flex-1 space-y-3 overflow-y-auto p-4">
                            {guardrailAlert && (
                                <Alert variant="destructive">
                                    <ShieldAlert className="size-4" />
                                    <AlertTitle>Pedagogical Guardrail Active</AlertTitle>
                                    <AlertDescription className="text-xs">{guardrailAlert}</AlertDescription>
                                </Alert>
                            )}

                            {errorText && (
                                <Alert variant="destructive">
                                    <AlertDescription className="text-xs">{errorText}</AlertDescription>
                                </Alert>
                            )}

                            {messages.length === 0 && (
                                <div className="text-muted-foreground rounded-lg border border-dashed p-5 text-center text-sm">
                                    Share your hypothesis or ask a conceptual question about this lesson. The Gemini Socratic Mentor will guide your
                                    reasoning without giving away final answers or executing commands.
                                </div>
                            )}

                            {messages.map((msg) => (
                                <div key={msg.message_id} className={`flex gap-2.5 ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    {msg.sender_type === 'ai_mentor' && (
                                        <div className="bg-primary/10 text-primary mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                                            <Bot className="size-4" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                                            msg.sender_type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
                                        }`}
                                    >
                                        <div>{msg.message_text}</div>
                                        <div className="mt-1.5 flex items-center gap-2 text-[10px] opacity-70">
                                            {msg.hint_level_used && <span>Hint L{msg.hint_level_used}</span>}
                                            {msg.token_count > 0 && <span>{msg.token_count} tokens</span>}
                                            {msg.guardrail_violation && <span className="font-semibold">Guardrail: {msg.guardrail_violation}</span>}
                                        </div>
                                    </div>
                                    {msg.sender_type === 'user' && (
                                        <div className="bg-muted mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                                            <UserIcon className="size-4" />
                                        </div>
                                    )}
                                </div>
                            ))}

                            {sending && (
                                <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                    <LoaderCircle className="size-4 animate-spin" /> AI Mentor is thinking...
                                </div>
                            )}
                            <div ref={bottomRef} />
                        </CardContent>

                        <form onSubmit={handleSubmit} className="border-t p-3">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    disabled={sending}
                                    placeholder="Explain your reasoning or ask a question..."
                                    className="border-input bg-background focus-visible:ring-ring flex-1 rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                />
                                <Button type="submit" size="icon" disabled={sending || !input.trim()}>
                                    <Send className="size-4" />
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
