import { cn } from '@/lib/utils';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Download,
    Folder,
    LoaderCircle,
    Maximize2,
    MessageSquare,
    Minimize2,
    Minus,
    PanelLeft,
    Plus,
    Send,
    ShieldAlert,
    ShieldCheck,
    X,
} from 'lucide-react';
import { FormEvent, KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    AssistantWorkspaceSidebar,
    type WorkspaceConversation,
    type WorkspaceData,
    type WorkspaceProject,
} from './assistant-workspace-sidebar';
import { MinimizedAssistantRail } from './minimized-assistant-rail';

export type AssistantContext = 'learner' | 'instructor' | 'admin';

type AssistantMode = 'closed' | 'minimized' | 'floating' | 'fullscreen';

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
}

const contextLabels: Record<AssistantContext, string> = {
    learner: 'Learner',
    instructor: 'Instructor',
    admin: 'Administrator',
};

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

function parseFilenameFromHeader(disposition: string | null): string {
    if (!disposition) return 'GuideSec_Learning_Material.pdf';
    const match = disposition.match(/filename="?([^";\n]+)"?/i);
    return match?.[1] ?? 'GuideSec_Learning_Material.pdf';
}

export function DashboardAiAssistant({
    context,
    geminiConfigured,
    geminiModel,
    welcomeMessage,
    suggestedPrompts,
}: DashboardAiAssistantProps) {
    const [mounted, setMounted] = useState(false);
    const [mode, setMode] = useState<AssistantMode>('floating');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [hasUnread, setHasUnread] = useState(false);

    const [workspace, setWorkspace] = useState<WorkspaceData>({ projects: [], pinned: [], recent: [] });
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
    const [messages, setMessages] = useState<AssistantMessage[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [exportingPdf, setExportingPdf] = useState(false);
    const [exportNotice, setExportNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const bottomRef = useRef<HTMLDivElement>(null);
    const modeRef = useRef<AssistantMode>(mode);

    const scrollToBottom = useCallback(() => {
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }, []);

    const loadWorkspace = useCallback(async () => {
        try {
            const response = await fetch(`/assistant/workspace?context=${encodeURIComponent(context)}`, {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            });
            if (!response.ok) return;
            const data: WorkspaceData = await response.json();
            setWorkspace(data);
        } catch {
            // Ignore background hydration errors
        }
    }, [context]);

    useEffect(() => {
        setMounted(true);
        void loadWorkspace();
    }, [loadWorkspace]);

    useEffect(() => {
        modeRef.current = mode;
        if (mode === 'floating' || mode === 'fullscreen') {
            setHasUnread(false);
            scrollToBottom();
        }
    }, [mode, scrollToBottom]);

    // Lock body scroll in fullscreen mode and allow Escape to restore floating mode
    useEffect(() => {
        if (mode !== 'fullscreen') {
            return;
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMode('floating');
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [mode]);

    // Support opening from sidebar link (#ai-assistant) without page reload
    useEffect(() => {
        const handleHash = () => {
            if (window.location.hash === '#ai-assistant') {
                setMode((prev) => (prev === 'closed' || prev === 'minimized' ? 'floating' : prev));
                setHasUnread(false);
            }
        };

        handleHash();
        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, []);

    const activeProject = useMemo(
        () => workspace.projects.find((p) => p.project_id === activeProjectId) ?? null,
        [workspace.projects, activeProjectId],
    );

    const selectConversation = async (conversation: WorkspaceConversation) => {
        setActiveConversationId(conversation.conversation_id);
        // Opening a standalone conversation clears project context; opening a project chat preserves its project context
        setActiveProjectId(conversation.project_id ?? null);
        setError(null);
        setExportNotice(null);
        setSidebarOpen(false);
        setLoadingHistory(true);

        try {
            const response = await fetch(`/assistant/conversations/${conversation.conversation_id}`, {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            });
            if (!response.ok) {
                throw new Error(`Unable to load conversation (HTTP ${response.status})`);
            }
            const data = await response.json();
            setMessages(data.messages ?? []);
            scrollToBottom();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load conversation.');
        } finally {
            setLoadingHistory(false);
        }
    };

    /**
     * projectId === null => Global New Conversation (explicitly clears project context).
     * projectId === string => Explicit "New Chat in Project".
     */
    const startNewConversation = (projectId: string | null) => {
        setActiveConversationId(null);
        setActiveProjectId(projectId);
        setMessages([]);
        setError(null);
        setExportNotice(null);
        setSidebarOpen(false);
    };

    const selectProject = (project: WorkspaceProject | null) => {
        setActiveProjectId(project?.project_id ?? null);
        setExportNotice(null);
        if (project && activeConversationId) {
            const belongs = project.conversations.some((c) => c.conversation_id === activeConversationId);
            if (!belongs) {
                setActiveConversationId(null);
                setMessages([]);
            }
        }
    };

    const createProject = async (name: string, description: string) => {
        const response = await fetch('/assistant/projects', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
            body: JSON.stringify({ name, description: description || null, context }),
        });
        if (!response.ok) {
            setError('Failed to create project.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
        if (data.project?.project_id) {
            setActiveProjectId(data.project.project_id);
            setActiveConversationId(null);
            setMessages([]);
        }
    };

    const renameProject = async (projectId: string, name: string, description: string) => {
        const response = await fetch(`/assistant/projects/${projectId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
            body: JSON.stringify({ name, description: description || null, context }),
        });
        if (!response.ok) {
            setError('Failed to update project.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
    };

    const deleteProject = async (projectId: string) => {
        const response = await fetch(`/assistant/projects/${projectId}?context=${encodeURIComponent(context)}`, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
        });
        if (!response.ok) {
            setError('Failed to delete project.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
        if (activeProjectId === projectId) {
            setActiveProjectId(null);
        }
    };

    const togglePin = async (conversationId: string) => {
        const response = await fetch(`/assistant/conversations/${conversationId}/pin`, {
            method: 'PATCH',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
        });
        if (!response.ok) {
            setError('Failed to update pin status.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
    };

    const moveConversation = async (conversationId: string, projectId: string | null) => {
        const response = await fetch(`/assistant/conversations/${conversationId}/move`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
            body: JSON.stringify({ project_id: projectId }),
        });
        if (!response.ok) {
            setError('Failed to move conversation.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
        if (activeConversationId === conversationId) {
            setActiveProjectId(projectId);
        }
    };

    const deleteConversation = async (conversationId: string) => {
        const response = await fetch(`/assistant/conversations/${conversationId}`, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...getCsrfHeaders(),
            },
            credentials: 'same-origin',
        });
        if (!response.ok) {
            setError('Failed to delete conversation.');
            return;
        }
        const data = await response.json();
        if (data.workspace) setWorkspace(data.workspace);
        if (activeConversationId === conversationId) {
            setActiveConversationId(null);
            setMessages([]);
        }
    };

    const handleExportPdf = async () => {
        if (exportingPdf) return;

        if (!activeConversationId) {
            setExportNotice({
                type: 'error',
                text: 'Send a message or select a conversation first to export it as a PDF.',
            });
            return;
        }

        setExportingPdf(true);
        setExportNotice(null);

        try {
            const response = await fetch(`/assistant/conversations/${activeConversationId}/export-pdf`, {
                method: 'GET',
                headers: {
                    Accept: 'application/pdf',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'same-origin',
            });

            if (!response.ok) {
                throw new Error(`Export failed (HTTP ${response.status})`);
            }

            const blob = await response.blob();
            const filename = parseFilenameFromHeader(response.headers.get('Content-Disposition'));
            const objectUrl = window.URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = objectUrl;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.URL.revokeObjectURL(objectUrl);

            setExportNotice({
                type: 'success',
                text: `Downloaded ${filename}`,
            });
            setTimeout(() => setExportNotice(null), 4000);
        } catch (err) {
            setExportNotice({
                type: 'error',
                text: err instanceof Error ? err.message : 'Unable to export PDF right now.',
            });
        } finally {
            setExportingPdf(false);
        }
    };

    const sendPrompt = async (promptText: string) => {
        const trimmed = promptText.trim();
        if (!trimmed || loading) return;

        setLoading(true);
        setError(null);
        setExportNotice(null);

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
                    conversation_id: activeConversationId,
                    project_id: activeProjectId,
                }),
            });

            const payload = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(payload.message || `Request failed (HTTP ${response.status})`);
            }

            if (payload.conversation_id) {
                setActiveConversationId(payload.conversation_id);
            }
            if (payload.workspace) {
                setWorkspace(payload.workspace);
            }

            const assistantMsg: AssistantMessage = payload.assistant_message ?? {
                id: `a-${Date.now()}`,
                role: 'assistant',
                text: payload.reply,
                tokenCount: payload.token_count ?? 0,
                guardrailTriggered: Boolean(payload.guardrail_triggered),
                violationType: payload.violation_type ?? null,
            };

            setMessages((prev) => [...prev, assistantMsg]);

            if (modeRef.current === 'closed' || modeRef.current === 'minimized') {
                setHasUnread(true);
            } else {
                scrollToBottom();
            }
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

    const handleComposerKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void sendPrompt(input);
        }
    };

    if (!mounted) {
        return null;
    }

    const renderTranscript = (isFullscreen: boolean) => (
        <>
            {/* Active Project Banner in Full-Screen Mode */}
            {isFullscreen && activeProject && (
                <div className="flex flex-wrap items-start justify-between gap-3 border border-[#810100]/30 bg-[#F2F0E4] px-4 py-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#810100]">
                            <Folder className="size-3.5 shrink-0" />
                            <span className="truncate">Project: {activeProject.name}</span>
                        </div>
                        {activeProject.description && <p className="mt-1 text-xs text-[#1B1717]/75">{activeProject.description}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={() => startNewConversation(activeProject.project_id)}
                        className="inline-flex shrink-0 items-center gap-1 border border-[#1B1717]/20 bg-[#EDEBDD] px-2.5 py-1 text-[11px] font-semibold text-[#1B1717] transition-colors hover:border-[#810100] hover:text-[#810100]"
                    >
                        <Plus className="size-3" /> New Chat in Project
                    </button>
                </div>
            )}

            {/* PDF Export Status Notice */}
            {isFullscreen && exportNotice && (
                <div
                    className={cn(
                        'flex items-center justify-between gap-3 border px-4 py-2.5 text-xs',
                        exportNotice.type === 'success'
                            ? 'border-[#1F5E3B]/40 bg-[#F2F0E4] text-[#1F5E3B]'
                            : 'border-[#810100] bg-[#F2F0E4] text-[#810100]',
                    )}
                >
                    <div className="flex items-center gap-2">
                        {exportNotice.type === 'success' ? (
                            <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                            <AlertCircle className="size-4 shrink-0" />
                        )}
                        <span className="font-medium">{exportNotice.text}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setExportNotice(null)}
                        aria-label="Dismiss export notice"
                        className="opacity-70 hover:opacity-100"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            )}

            {/* Welcome Card & Central Suggested Prompts when conversation is empty */}
            {!loadingHistory && messages.length === 0 && (
                <>
                    <div className={cn('border border-[#1B1717]/15', isFullscreen ? 'bg-[#F2F0E4] p-5' : 'bg-[#EDEBDD] p-3')}>
                        <p className={cn('leading-relaxed text-[#1B1717]', isFullscreen ? 'text-sm' : 'text-xs')}>{welcomeMessage}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#1B1717]/60">
                            <ShieldCheck className="size-3.5 text-[#810100]" aria-hidden="true" />
                            GuideSec Guardrails Active · Guide, Don&apos;t Execute
                        </p>
                    </div>

                    <div className="space-y-2">
                        <div className="text-[11px] font-semibold tracking-wider text-[#1B1717]/60 uppercase">Suggested Prompts</div>
                        <div className={cn('grid gap-2', isFullscreen ? 'sm:grid-cols-2' : 'grid-cols-1')}>
                            {suggestedPrompts.map((prompt) => (
                                <button
                                    key={prompt}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => void sendPrompt(prompt)}
                                    className={cn(
                                        'w-full rounded-none border border-[#1B1717]/15 text-left font-medium text-[#1B1717] transition-colors hover:border-[#810100] hover:text-[#810100] disabled:opacity-50',
                                        isFullscreen
                                            ? 'bg-[#F2F0E4] px-4 py-3 text-sm hover:bg-[#F2F0E4]'
                                            : 'bg-[#EDEBDD]/80 px-3 py-2 text-xs hover:bg-[#EDEBDD]',
                                    )}
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {loadingHistory && (
                <div className="flex items-center gap-2 border border-[#1B1717]/15 bg-[#F2F0E4] px-4 py-3 text-xs text-[#1B1717]/75">
                    <LoaderCircle className="size-4 animate-spin text-[#810100]" />
                    <span>Loading conversation history...</span>
                </div>
            )}

            {/* Messages */}
            {messages.map((msg) => (
                <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div
                        className={cn(
                            'border leading-relaxed whitespace-pre-wrap',
                            isFullscreen ? 'max-w-[80%] px-4 py-3.5 text-sm' : 'max-w-[88%] px-3 py-2.5 text-xs',
                            msg.role === 'user'
                                ? 'border-[#810100] bg-[#810100] text-[#EDEBDD]'
                                : isFullscreen
                                  ? 'border-[#1B1717]/15 bg-[#F2F0E4] text-[#1B1717]'
                                  : 'border-[#1B1717]/15 bg-[#EDEBDD] text-[#1B1717]',
                        )}
                    >
                        {msg.guardrailTriggered && (
                            <div className="mb-2 flex items-center gap-1.5 border-b border-[#810100]/25 pb-1.5 text-[10px] font-semibold tracking-wide text-[#810100] uppercase">
                                <ShieldAlert className="size-3 shrink-0" />
                                Guardrail: {msg.violationType?.replaceAll('_', ' ') ?? 'policy'}
                            </div>
                        )}
                        <div>{msg.text}</div>
                        {msg.role === 'assistant' && (msg.tokenCount ?? 0) > 0 && (
                            <div className="mt-2 text-[10px] text-[#1B1717]/55">{msg.tokenCount} tokens</div>
                        )}
                    </div>
                </div>
            ))}

            {loading && (
                <div
                    className={cn(
                        'flex items-center gap-2 border border-[#1B1717]/15 px-3.5 py-2.5 text-[#1B1717]/75',
                        isFullscreen ? 'bg-[#F2F0E4] text-sm' : 'bg-[#EDEBDD] text-xs',
                    )}
                >
                    <LoaderCircle className="size-4 animate-spin text-[#810100]" />
                    <span>Consulting Gemini ({geminiModel})...</span>
                </div>
            )}

            {error && (
                <div className="flex items-start gap-2 border border-[#810100] bg-[#F2F0E4] p-3 text-xs text-[#810100]">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                        <div className="font-semibold">Assistant Error</div>
                        <p className="mt-0.5 text-[#1B1717]/80">{error}</p>
                    </div>
                </div>
            )}

            <div ref={bottomRef} />
        </>
    );

    let overlay: React.ReactNode;

    if (mode === 'fullscreen') {
        overlay = (
            <div
                id="ai-assistant"
                role="dialog"
                aria-modal="true"
                aria-label="GuideSec AI Assistant Full-Screen Workspace"
                className="font-montserrat fixed inset-0 z-[9999] flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-[#EDEBDD] text-[#1B1717]"
            >
                {/* Full-Screen Top Header */}
                <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#1B1717]/20 bg-[#810100] px-4 text-[#EDEBDD] sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            aria-label="Toggle workspace sidebar"
                            title="Toggle sidebar"
                            className="inline-flex size-8 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD] lg:hidden"
                        >
                            <PanelLeft className="size-4" />
                        </button>
                        <MessageSquare className="size-4 shrink-0 text-[#EDEBDD]" aria-hidden="true" />
                        <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-bold tracking-tight">GuideSec AI Assistant</span>
                            <span className="hidden border border-[#EDEBDD]/35 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase sm:inline-block">
                                {contextLabels[context]}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {/* Download PDF Button */}
                        <button
                            type="button"
                            disabled={exportingPdf}
                            onClick={() => void handleExportPdf()}
                            title="Download active conversation as offline PDF learning material"
                            aria-label="Download PDF"
                            className="inline-flex items-center gap-1.5 rounded-none border border-[#EDEBDD]/40 bg-[#EDEBDD] px-3 py-1.5 text-xs font-semibold text-[#810100] transition-colors hover:bg-[#F2F0E4] disabled:opacity-60"
                        >
                            {exportingPdf ? <LoaderCircle className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                            <span className="hidden sm:inline">{exportingPdf ? 'Exporting...' : 'Download PDF'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setMode('floating')}
                            title="Restore floating mode (Esc)"
                            aria-label="Restore floating mode"
                            className="inline-flex items-center gap-1.5 rounded-none border border-[#EDEBDD]/35 bg-[#630000]/60 px-3 py-1.5 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                        >
                            <ArrowLeft className="size-3.5 sm:hidden" />
                            <Minimize2 className="hidden size-3.5 sm:block" />
                            <span className="hidden sm:inline">Floating Mode</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setMode('closed')}
                            title="Close AI Assistant"
                            aria-label="Close AI Assistant"
                            className="inline-flex size-8 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD]"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </header>

                {/* Full-Screen Body: Structured Workspace Sidebar + Central Chat Area */}
                <div className="relative flex min-h-0 flex-1 overflow-hidden">
                    <AssistantWorkspaceSidebar
                        workspace={workspace}
                        activeConversationId={activeConversationId}
                        activeProjectId={activeProjectId}
                        geminiConfigured={geminiConfigured}
                        geminiModel={geminiModel}
                        sidebarOpen={sidebarOpen}
                        onNewConversation={startNewConversation}
                        onSelectConversation={(c) => void selectConversation(c)}
                        onSelectProject={selectProject}
                        onCreateProject={createProject}
                        onRenameProject={renameProject}
                        onDeleteProject={deleteProject}
                        onTogglePin={togglePin}
                        onMoveConversation={moveConversation}
                        onDeleteConversation={deleteConversation}
                    />

                    {/* Central ChatGPT-Style Conversation Column */}
                    <main className="flex min-w-0 flex-1 flex-col bg-[#EDEBDD]">
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
                                {renderTranscript(true)}
                            </div>
                        </div>

                        {/* Bottom-Anchored Composer (Enter to send, Shift+Enter for newline) */}
                        <div className="shrink-0 border-t border-[#1B1717]/15 bg-[#F2F0E4] px-4 py-4 sm:px-6">
                            <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-3xl items-end gap-2.5">
                                <textarea
                                    rows={1}
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleComposerKeyDown}
                                    disabled={loading}
                                    placeholder={
                                        activeProject
                                            ? `Message GuideSec AI in "${activeProject.name}"... (Shift+Enter for newline)`
                                            : 'Message GuideSec AI Assistant... (Shift+Enter for newline)'
                                    }
                                    aria-label="Message GuideSec AI Assistant"
                                    className="max-h-36 min-h-[44px] min-w-0 flex-1 resize-none rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-4 py-2.5 text-sm text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none disabled:opacity-60"
                                />
                                <button
                                    type="submit"
                                    disabled={loading || !input.trim()}
                                    aria-label="Send message"
                                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-none bg-[#810100] px-4 text-xs font-semibold tracking-wide text-[#EDEBDD] transition-colors hover:bg-[#630000] disabled:opacity-45"
                                >
                                    <Send className="size-4" />
                                    <span className="hidden sm:inline">Send</span>
                                </button>
                            </form>
                            <div className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-[#1B1717]/55">
                                <kbd className="border border-[#1B1717]/20 px-1 font-mono text-[10px]">Enter</kbd> to send ·{' '}
                                <kbd className="border border-[#1B1717]/20 px-1 font-mono text-[10px]">Shift+Enter</kbd> for newline ·{' '}
                                <kbd className="border border-[#1B1717]/20 px-1 font-mono text-[10px]">Esc</kbd> for floating mode
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        );
    } else if (mode === 'floating') {
        overlay = (
            <section
                id="ai-assistant"
                role="dialog"
                aria-label="GuideSec AI Assistant"
                className="font-montserrat fixed right-4 bottom-4 z-[9999] flex h-[min(540px,calc(100dvh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] text-[#1B1717] shadow-[0_12px_36px_rgba(27,23,23,0.22)] sm:right-6 sm:bottom-6"
            >
                {/* Floating Burgundy Header */}
                <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1B1717]/20 bg-[#810100] px-4 py-3 text-[#EDEBDD]">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <MessageSquare className="size-4 shrink-0 text-[#EDEBDD]" aria-hidden="true" />
                            <h2 className="truncate text-sm font-bold tracking-tight">AI Assistant</h2>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#EDEBDD]/85">
                            <span
                                className={cn('inline-block size-1.5 shrink-0', geminiConfigured ? 'bg-[#EDEBDD]' : 'bg-[#EDEBDD]/40')}
                                aria-hidden="true"
                            />
                            <span className="truncate font-medium">
                                {geminiConfigured ? `Connected · ${geminiModel}` : 'Unavailable · GEMINI_API_KEY not set'}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                        {messages.length > 0 && (
                            <button
                                type="button"
                                onClick={() => startNewConversation(null)}
                                title="New standalone conversation"
                                aria-label="New conversation"
                                className="inline-flex size-7 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD]"
                            >
                                <Plus className="size-3.5" />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setMode('minimized')}
                            title="Minimize to vertical sidebar"
                            aria-label="Minimize AI Assistant"
                            className="inline-flex size-7 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD]"
                        >
                            <Minus className="size-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('fullscreen')}
                            title="Expand to full-screen workspace"
                            aria-label="Expand AI Assistant to full screen"
                            className="inline-flex size-7 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD]"
                        >
                            <Maximize2 className="size-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('closed')}
                            title="Close"
                            aria-label="Close AI Assistant"
                            className="inline-flex size-7 items-center justify-center rounded-none text-[#EDEBDD]/85 transition-colors hover:bg-[#630000] hover:text-[#EDEBDD]"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>
                </header>

                {/* Scrollable Floating Body */}
                <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-[#F2F0E4] px-4 py-4">{renderTranscript(false)}</div>

                {/* Anchored Floating Composer */}
                <form onSubmit={handleSubmit} className="shrink-0 border-t border-[#1B1717]/15 bg-[#EDEBDD] p-3">
                    <div className="flex items-end gap-2">
                        <textarea
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleComposerKeyDown}
                            disabled={loading}
                            placeholder="Ask GuideSec AI Assistant..."
                            aria-label="Ask GuideSec AI Assistant"
                            className="max-h-24 min-h-[36px] min-w-0 flex-1 resize-none rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-3 py-2 text-xs text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none disabled:opacity-60"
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
            </section>
        );
    } else if (mode === 'minimized') {
        overlay = (
            <MinimizedAssistantRail
                workspace={workspace}
                activeConversationId={activeConversationId}
                geminiConfigured={geminiConfigured}
                geminiModel={geminiModel}
                hasUnread={hasUnread}
                exportingPdf={exportingPdf}
                onExpandFloating={() => setMode('floating')}
                onOpenFullscreen={() => setMode('fullscreen')}
                onCloseToBubble={() => setMode('closed')}
                onExportPdf={handleExportPdf}
                onNewStandaloneConversation={() => {
                    startNewConversation(null);
                    setMode('floating');
                }}
                onSelectConversation={(conv) => {
                    setMode('floating');
                    void selectConversation(conv);
                }}
                onOpenProject={(project) => {
                    selectProject(project);
                    setMode('fullscreen');
                }}
                onNewChatInProject={(projectId) => {
                    startNewConversation(projectId);
                    setMode('floating');
                }}
                onCreateProject={createProject}
                onRenameProject={renameProject}
                onDeleteProject={deleteProject}
                onTogglePin={togglePin}
                onMoveConversation={moveConversation}
                onDeleteConversation={deleteConversation}
            />
        );
    } else {
        overlay = (
            <button
                type="button"
                onClick={() => setMode('floating')}
                aria-label="Open GuideSec AI Assistant"
                title="Open AI Assistant"
                className="font-montserrat fixed right-4 bottom-4 z-[9999] inline-flex size-14 items-center justify-center rounded-full border border-[#1B1717]/25 bg-[#810100] text-[#EDEBDD] shadow-[0_8px_24px_rgba(27,23,23,0.28)] transition-colors hover:bg-[#630000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1717] sm:right-6 sm:bottom-6"
            >
                <MessageSquare className="size-6" aria-hidden="true" />
                {hasUnread && (
                    <span
                        aria-label="Unread AI Assistant message"
                        className="absolute top-2 right-2 size-2.5 rounded-full bg-[#EDEBDD] ring-2 ring-[#810100]"
                    />
                )}
            </button>
        );
    }

    return createPortal(overlay, document.body);
}
