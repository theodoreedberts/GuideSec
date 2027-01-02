import { cn } from '@/lib/utils';
import { AlertCircle, Bot, LoaderCircle, RotateCcw, Send, ShieldAlert, User as UserIcon } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';

export type AssistantContext = 'learner' | 'instructor' | 'admin';

interface AssistantMessage {
    id: string;
    role: 'user' | 'assistant';
    text: string;
    tokenCount?: number;
    guardrailTriggered?: boolean;
    violationType?: string | null;
}

interface DashboardAiAssistantProps {
    context: AssistantContext;
    geminiConfigured: boolean;
    geminiModel: string;
    welcomeMessage: string;
    suggestedPrompts: string[];
    className?: string;
}

function getCsrfHeaders(): Record<string, string> {
    const cookieMatch = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    if (cookieMatch) {
        return { 'X-XSRF-TOKEN': decodeURIComponent(cookieMatch[1]) };
    }

    const meta = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (meta) {
        return { 'X-CSRF-TOKEN': meta };
    }

    return {};
}

export function DashboardAiAssistant({
    context,
    geminiConfigured,
    geminiModel,
    welcomeMessage,
    suggestedPrompts,
    className,
}: DashboardAiAssistantProps) {
    const [messages, setMessages] = useState<AssistantMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    };

    const sendPrompt = async (promptText: string) => {
        const trimmed = promptText.trim();
        if (!trimmed || loading) return;

        setLoading(true);
        setError(null);

        const optimisticUserMsg: AssistantMessage = {
            id: `u-${Date.now()}`,
            role: 'user',
            text: trimmed,
        };
        setMessages((prev) => [...prev, optimisticUserMsg]);
        setInput('');
        scrollToBottom();

        try {
            const response = await fetch('/assistant/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...getCsrfHeaders(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    message: trimmed,
                    context,
                }),
            });

            const payload = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(payload.message || `Request failed (HTTP ${response.status})`);
            }

            const assistantMsg: AssistantMessage = {
                id: `a-${Date.now()}`,
                role: 'assistant',
                text: payload.reply,
                tokenCount: payload.token_count ?? 0,
                guardrailTriggered: Boolean(payload.guardrail_triggered),
                violationType: payload.violation_type ?? null,
            };

            setMessages((prev) => [...prev, assistantMsg]);
            scrollToBottom();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to communicate with the AI Assistant.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        void sendPrompt(input);
    };

    const handleReset = async () => {
        setError(null);
        setMessages([]);

        await fetch('/assistant/reset', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
            body: JSON.stringify({ context }),
        }).catch(() => undefined);
    };

    return (
        <aside
            id="ai-assistant"
            aria-label="GuideSec AI Assistant"
            className={cn('flex h-full flex-col bg-[#F2F0E4] text-[#1B1717]', className)}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#1B1717]/15 px-5 py-4">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <Bot className="size-4 shrink-0 text-[#810100]" />
                        <h2 className="text-sm font-bold tracking-tight text-[#1B1717]">AI Assistant</h2>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#1B1717]/70">
                        <span
                            className={cn('inline-block size-2 shrink-0', geminiConfigured ? 'bg-[#1F5E3B]' : 'bg-[#810100]')}
                            aria-hidden="true"
                        />
                        <span className="truncate font-medium">
                            {geminiConfigured ? `Connected · ${geminiModel}` : 'Unavailable · GEMINI_API_KEY not set'}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleReset}
                    title="Clear conversation"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-none border border-[#1B1717]/15 bg-[#EDEBDD] text-[#1B1717]/75 transition-colors hover:border-[#810100] hover:text-[#810100]"
                >
                    <RotateCcw className="size-3.5" />
                </button>
            </div>

            {/* Messages / Empty State */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* Contextual welcome card */}
                <div className="border border-[#1B1717]/15 bg-[#EDEBDD] p-3.5">
                    <p className="text-xs leading-relaxed text-[#1B1717]">{welcomeMessage}</p>
                    <p className="mt-2 text-[11px] font-medium text-[#1B1717]/60">
                        Protected by GuideSec Guardrails · Guide, Don&apos;t Execute
                    </p>
                </div>

                {/* Suggested prompts when chat is empty */}
                {messages.length === 0 && (
                    <div className="space-y-2">
                        <div className="text-[11px] font-semibold tracking-wider text-[#1B1717]/60 uppercase">Suggested Prompts</div>
                        <div className="flex flex-col gap-1.5">
                            {suggestedPrompts.map((prompt) => (
                                <button
                                    key={prompt}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => void sendPrompt(prompt)}
                                    className="w-full rounded-none border border-[#1B1717]/15 bg-[#EDEBDD]/70 px-3 py-2 text-left text-xs font-medium text-[#1B1717] transition-colors hover:border-[#810100] hover:bg-[#EDEBDD] hover:text-[#810100] disabled:opacity-50"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Chat transcript */}
                {messages.map((msg) => (
                    <div key={msg.id} className={cn('flex gap-2.5', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                        {msg.role === 'assistant' && (
                            <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center border border-[#810100]/30 bg-[#EDEBDD] text-[#810100]">
                                <Bot className="size-3.5" />
                            </div>
                        )}
                        <div
                            className={cn(
                                'max-w-[85%] border px-3 py-2.5 text-xs leading-relaxed whitespace-pre-wrap',
                                msg.role === 'user'
                                    ? 'border-[#810100] bg-[#810100] text-[#EDEBDD]'
                                    : 'border-[#1B1717]/15 bg-[#EDEBDD] text-[#1B1717]',
                            )}
                        >
                            {msg.guardrailTriggered && (
                                <div className="mb-1.5 flex items-center gap-1.5 border-b border-[#810100]/25 pb-1 text-[10px] font-semibold tracking-wide text-[#810100] uppercase">
                                    <ShieldAlert className="size-3" />
                                    Guardrail: {msg.violationType?.replaceAll('_', ' ') ?? 'policy'}
                                </div>
                            )}
                            <div>{msg.text}</div>
                            {msg.role === 'assistant' && (msg.tokenCount ?? 0) > 0 && (
                                <div className="mt-1.5 text-[10px] text-[#1B1717]/55">{msg.tokenCount} tokens</div>
                            )}
                        </div>
                        {msg.role === 'user' && (
                            <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center border border-[#1B1717]/20 bg-[#EDEBDD] text-[#1B1717]">
                                <UserIcon className="size-3.5" />
                            </div>
                        )}
                    </div>
                ))}

                {loading && (
                    <div className="flex items-center gap-2 border border-[#1B1717]/15 bg-[#EDEBDD] px-3 py-2 text-xs text-[#1B1717]/75">
                        <LoaderCircle className="size-3.5 animate-spin text-[#810100]" />
                        <span>Consulting Gemini ({geminiModel})...</span>
                    </div>
                )}

                {error && (
                    <div className="flex items-start gap-2 border border-[#810100] bg-[#EDEBDD] p-3 text-xs text-[#810100]">
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        <div className="min-w-0 flex-1">
                            <div className="font-semibold">Assistant Error</div>
                            <p className="mt-0.5 text-[#1B1717]/80">{error}</p>
                        </div>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="border-t border-[#1B1717]/15 bg-[#EDEBDD]/60 p-4">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={loading}
                        placeholder="Ask GuideSec AI Assistant..."
                        aria-label="Ask GuideSec AI Assistant"
                        className="min-w-0 flex-1 rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-3 py-2 text-xs text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none disabled:opacity-60"
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        aria-label="Send message"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none bg-[#810100] text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-45"
                    >
                        <Send className="size-3.5" />
                    </button>
                </div>
            </form>
        </aside>
    );
}
