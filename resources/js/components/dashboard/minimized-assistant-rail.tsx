import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
    Check,
    Clock,
    Download,
    Folder,
    FolderMinus,
    FolderOpen,
    FolderPlus,
    LoaderCircle,
    Maximize2,
    MessageSquare,
    PanelLeftOpen,
    Pencil,
    Pin,
    PinOff,
    Plus,
    Search,
    SquarePen,
    Trash2,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type WorkspaceConversation, type WorkspaceData, type WorkspaceProject } from './assistant-workspace-sidebar';

type RailPanel = 'search' | 'pinned' | 'recent' | 'projects' | null;

interface MinimizedAssistantRailProps {
    workspace: WorkspaceData;
    activeConversationId: string | null;
    geminiConfigured: boolean;
    geminiModel: string;
    hasUnread: boolean;
    exportingPdf: boolean;
    onExpandFloating: () => void;
    onOpenFullscreen: () => void;
    onCloseToBubble: () => void;
    onExportPdf: () => Promise<void>;
    onNewStandaloneConversation: () => void;
    onSelectConversation: (conversation: WorkspaceConversation) => void;
    onOpenProject: (project: WorkspaceProject) => void;
    onNewChatInProject: (projectId: string) => void;
    onCreateProject: (name: string, description: string) => Promise<void>;
    onRenameProject: (projectId: string, name: string, description: string) => Promise<void>;
    onDeleteProject: (projectId: string) => Promise<void>;
    onTogglePin: (conversationId: string) => Promise<void>;
    onMoveConversation: (conversationId: string, projectId: string | null) => Promise<void>;
    onDeleteConversation: (conversationId: string) => Promise<void>;
}

export function MinimizedAssistantRail({
    workspace,
    activeConversationId,
    geminiConfigured,
    geminiModel,
    hasUnread,
    exportingPdf,
    onExpandFloating,
    onOpenFullscreen,
    onCloseToBubble,
    onExportPdf,
    onNewStandaloneConversation,
    onSelectConversation,
    onOpenProject,
    onNewChatInProject,
    onCreateProject,
    onRenameProject,
    onDeleteProject,
    onTogglePin,
    onMoveConversation,
    onDeleteConversation,
}: MinimizedAssistantRailProps) {
    const [activePanel, setActivePanel] = useState<RailPanel>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [movingConversationId, setMovingConversationId] = useState<string | null>(null);

    const [showCreateProject, setShowCreateProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [newProjectDesc, setNewProjectDesc] = useState('');
    const [creatingProject, setCreatingProject] = useState(false);

    const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
    const [editProjectName, setEditProjectName] = useState('');
    const [editProjectDesc, setEditProjectDesc] = useState('');

    const [pendingDeleteProject, setPendingDeleteProject] = useState<WorkspaceProject | null>(null);
    const [deletingProject, setDeletingProject] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);

    // Dismiss active popover on outside click or Escape key
    useEffect(() => {
        if (!activePanel && !pendingDeleteProject) return;

        const handleMouseDown = (e: MouseEvent) => {
            if (pendingDeleteProject) return;
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setActivePanel(null);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (pendingDeleteProject) {
                    setPendingDeleteProject(null);
                } else {
                    setActivePanel(null);
                }
            }
        };

        document.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [activePanel, pendingDeleteProject]);

    const allConversations = useMemo(() => {
        const map = new Map<string, WorkspaceConversation>();
        for (const c of workspace.pinned) map.set(c.conversation_id, c);
        for (const c of workspace.recent) map.set(c.conversation_id, c);
        for (const p of workspace.projects) {
            for (const c of p.conversations) map.set(c.conversation_id, c);
        }
        return Array.from(map.values());
    }, [workspace]);

    const filteredConversations = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return allConversations;
        return allConversations.filter((c) => c.title.toLowerCase().includes(q));
    }, [allConversations, searchQuery]);

    const togglePanel = (panel: Exclude<RailPanel, null>) => {
        setMovingConversationId(null);
        setActivePanel((prev) => (prev === panel ? null : panel));
    };

    const handleCreateProject = async (e: FormEvent) => {
        e.preventDefault();
        if (!newProjectName.trim() || creatingProject) return;
        setCreatingProject(true);
        try {
            await onCreateProject(newProjectName.trim(), newProjectDesc.trim());
            setNewProjectName('');
            setNewProjectDesc('');
            setShowCreateProject(false);
        } finally {
            setCreatingProject(false);
        }
    };

    const handleRenameProject = async (e: FormEvent, projectId: string) => {
        e.preventDefault();
        if (!editProjectName.trim()) return;
        await onRenameProject(projectId, editProjectName.trim(), editProjectDesc.trim());
        setEditingProjectId(null);
    };

    const confirmDeleteProject = async () => {
        if (!pendingDeleteProject || deletingProject) return;
        setDeletingProject(true);
        try {
            await onDeleteProject(pendingDeleteProject.project_id);
            setPendingDeleteProject(null);
        } finally {
            setDeletingProject(false);
        }
    };

    const renderConversationItem = (conv: WorkspaceConversation, inProject = false) => {
        const isActive = conv.conversation_id === activeConversationId;
        const isMoving = movingConversationId === conv.conversation_id;

        return (
            <div key={`${inProject ? 'rp' : 'rl'}-${conv.conversation_id}`} className="space-y-1">
                <div
                    className={cn(
                        'flex items-center justify-between gap-1 border px-2.5 py-2 text-xs transition-colors',
                        isActive
                            ? 'border-[#810100] bg-[#EDEBDD] font-semibold text-[#810100]'
                            : 'border-transparent hover:border-[#1B1717]/15 hover:bg-[#EDEBDD]/75',
                    )}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setActivePanel(null);
                            onSelectConversation(conv);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        title={conv.title}
                    >
                        <MessageSquare className="size-3.5 shrink-0 opacity-65" />
                        <span className="truncate">{conv.title}</span>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                        <button
                            type="button"
                            onClick={() => void onTogglePin(conv.conversation_id)}
                            title={conv.is_pinned ? 'Unpin' : 'Pin'}
                            aria-label={conv.is_pinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`}
                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 hover:text-[#810100]"
                        >
                            {conv.is_pinned ? <PinOff className="size-3" /> : <Pin className="size-3" />}
                        </button>

                        {inProject ? (
                            <button
                                type="button"
                                onClick={() => void onMoveConversation(conv.conversation_id, null)}
                                title="Remove from project"
                                aria-label={`Remove ${conv.title} from project`}
                                className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 hover:text-[#810100]"
                            >
                                <FolderMinus className="size-3" />
                            </button>
                        ) : (
                            workspace.projects.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setMovingConversationId(isMoving ? null : conv.conversation_id)}
                                    title="Move to project"
                                    aria-label={`Move ${conv.title} to project`}
                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 hover:text-[#810100]"
                                >
                                    <FolderPlus className="size-3" />
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() => void onDeleteConversation(conv.conversation_id)}
                            title="Delete conversation"
                            aria-label={`Delete ${conv.title}`}
                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/60 hover:text-[#810100]"
                        >
                            <Trash2 className="size-3" />
                        </button>
                    </div>
                </div>

                {isMoving && (
                    <div className="flex items-center gap-1.5 border border-[#1B1717]/20 bg-[#EDEBDD] p-2">
                        <select
                            aria-label="Select target project"
                            defaultValue={conv.project_id ?? ''}
                            onChange={(e) => {
                                const val = e.target.value || null;
                                setMovingConversationId(null);
                                void onMoveConversation(conv.conversation_id, val);
                            }}
                            className="min-w-0 flex-1 rounded-none border border-[#1B1717]/20 bg-[#F2F0E4] px-2 py-1 text-[11px] text-[#1B1717] focus:border-[#810100] focus:outline-none"
                        >
                            <option value="">No Project (Recent Chats)</option>
                            {workspace.projects.map((p) => (
                                <option key={p.project_id} value={p.project_id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => setMovingConversationId(null)}
                            aria-label="Cancel move"
                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 hover:text-[#810100]"
                        >
                            <X className="size-3" />
                        </button>
                    </div>
                )}
            </div>
        );
    };

    const tooltipClass =
        'z-[10000] rounded-none border border-[#1B1717]/20 bg-[#1B1717] px-2.5 py-1 text-[11px] font-medium text-[#EDEBDD] shadow-sm';

    const iconBtnClass = (isActive: boolean) =>
        cn(
            'relative inline-flex size-10 items-center justify-center rounded-none border-l-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#810100]',
            isActive
                ? 'border-[#810100] bg-[#EDEBDD] text-[#810100]'
                : 'border-transparent text-[#1B1717]/75 hover:bg-[#EDEBDD]/80 hover:text-[#810100]',
        );

    return (
        <TooltipProvider delayDuration={180}>
            <div ref={containerRef} id="ai-assistant" className="font-montserrat fixed top-16 right-0 bottom-0 z-[9999] flex items-stretch">
                {/* Contextual Popover Panel (Left of Rail, Independent of Dashboard Layout) */}
                {activePanel && (
                    <section
                        role="dialog"
                        aria-label={`AI Assistant ${activePanel}`}
                        className="my-4 mr-2 flex max-h-[calc(100dvh-6rem)] w-[min(340px,calc(100vw-4.5rem))] flex-col self-start overflow-hidden rounded-none border border-[#1B1717]/20 bg-[#F2F0E4] text-[#1B1717] shadow-[0_10px_28px_rgba(27,23,23,0.18)]"
                    >
                        <header className="flex shrink-0 items-center justify-between border-b border-[#1B1717]/15 bg-[#EDEBDD] px-3.5 py-2.5">
                            <span className="text-xs font-bold tracking-wide text-[#1B1717] uppercase">
                                {activePanel === 'search'
                                    ? 'Search Conversations'
                                    : activePanel === 'pinned'
                                      ? `Pinned Chats (${workspace.pinned.length})`
                                      : activePanel === 'recent'
                                        ? `Recent Chats (${workspace.recent.length})`
                                        : `Projects (${workspace.projects.length})`}
                            </span>
                            <div className="flex items-center gap-1.5">
                                {activePanel === 'projects' && (
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateProject((prev) => !prev)}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#810100] hover:underline"
                                    >
                                        <FolderPlus className="size-3" /> New
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setActivePanel(null)}
                                    aria-label="Close panel"
                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 hover:text-[#810100]"
                                >
                                    <X className="size-3.5" />
                                </button>
                            </div>
                        </header>

                        <div className="min-h-0 flex-1 overflow-y-auto p-3">
                            {/* Search Panel */}
                            {activePanel === 'search' && (
                                <div className="space-y-3">
                                    <div className="relative">
                                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#1B1717]/50" />
                                        <input
                                            type="text"
                                            autoFocus
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search chat titles..."
                                            aria-label="Search conversations"
                                            className="w-full rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] py-1.5 pr-3 pl-8 text-xs text-[#1B1717] placeholder:text-[#1B1717]/50 focus:border-[#810100] focus:outline-none"
                                        />
                                    </div>
                                    {filteredConversations.length === 0 ? (
                                        <p className="py-4 text-center text-xs text-[#1B1717]/60">No matching conversations found.</p>
                                    ) : (
                                        <div className="space-y-1">{filteredConversations.map((conv) => renderConversationItem(conv, false))}</div>
                                    )}
                                </div>
                            )}

                            {/* Pinned Panel */}
                            {activePanel === 'pinned' && (
                                <div className="space-y-1">
                                    {workspace.pinned.length === 0 ? (
                                        <p className="py-4 text-center text-xs text-[#1B1717]/60">No pinned conversations yet.</p>
                                    ) : (
                                        workspace.pinned.map((conv) => renderConversationItem(conv, false))
                                    )}
                                </div>
                            )}

                            {/* Recent Chats Panel */}
                            {activePanel === 'recent' && (
                                <div className="space-y-1">
                                    {workspace.recent.length === 0 ? (
                                        <p className="py-4 text-center text-xs text-[#1B1717]/60">No standalone conversations yet.</p>
                                    ) : (
                                        workspace.recent.map((conv) => renderConversationItem(conv, false))
                                    )}
                                </div>
                            )}

                            {/* Projects Panel (Full CRUD + Nested Conversations) */}
                            {activePanel === 'projects' && (
                                <div className="space-y-2.5">
                                    {showCreateProject && (
                                        <form onSubmit={handleCreateProject} className="space-y-2 border border-[#1B1717]/20 bg-[#EDEBDD] p-2.5">
                                            <input
                                                type="text"
                                                required
                                                maxLength={120}
                                                value={newProjectName}
                                                onChange={(e) => setNewProjectName(e.target.value)}
                                                placeholder="Project name..."
                                                aria-label="Project name"
                                                className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2.5 py-1.5 text-xs focus:border-[#810100] focus:outline-none"
                                            />
                                            <textarea
                                                rows={2}
                                                maxLength={1000}
                                                value={newProjectDesc}
                                                onChange={(e) => setNewProjectDesc(e.target.value)}
                                                placeholder="Optional description..."
                                                aria-label="Project description"
                                                className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2.5 py-1.5 text-xs focus:border-[#810100] focus:outline-none"
                                            />
                                            <div className="flex justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCreateProject(false)}
                                                    className="border border-[#1B1717]/20 px-2.5 py-1 text-[11px]"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={creatingProject || !newProjectName.trim()}
                                                    className="bg-[#810100] px-2.5 py-1 text-[11px] font-semibold text-[#EDEBDD] disabled:opacity-50"
                                                >
                                                    Create
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {workspace.projects.length === 0 ? (
                                        <p className="py-4 text-center text-xs text-[#1B1717]/60">No projects yet. Click &ldquo;New&rdquo; to create one.</p>
                                    ) : (
                                        workspace.projects.map((project) => {
                                            const isEditing = editingProjectId === project.project_id;
                                            return (
                                                <div key={project.project_id} className="border border-[#1B1717]/15 bg-[#EDEBDD]/60">
                                                    {isEditing ? (
                                                        <form onSubmit={(e) => void handleRenameProject(e, project.project_id)} className="space-y-1.5 p-2">
                                                            <input
                                                                type="text"
                                                                required
                                                                value={editProjectName}
                                                                onChange={(e) => setEditProjectName(e.target.value)}
                                                                aria-label="Edit project name"
                                                                className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2 py-1 text-xs focus:border-[#810100] focus:outline-none"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={editProjectDesc}
                                                                onChange={(e) => setEditProjectDesc(e.target.value)}
                                                                placeholder="Description (optional)"
                                                                aria-label="Edit project description"
                                                                className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2 py-1 text-xs focus:border-[#810100] focus:outline-none"
                                                            />
                                                            <div className="flex justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingProjectId(null)}
                                                                    className="inline-flex size-6 items-center justify-center border border-[#1B1717]/20"
                                                                >
                                                                    <X className="size-3" />
                                                                </button>
                                                                <button
                                                                    type="submit"
                                                                    className="inline-flex size-6 items-center justify-center bg-[#810100] text-[#EDEBDD]"
                                                                >
                                                                    <Check className="size-3" />
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 text-xs">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setActivePanel(null);
                                                                    onOpenProject(project);
                                                                }}
                                                                className="flex min-w-0 flex-1 items-center gap-2 text-left font-semibold text-[#1B1717] hover:text-[#810100]"
                                                            >
                                                                <FolderOpen className="size-3.5 shrink-0 text-[#810100]" />
                                                                <span className="truncate">{project.name}</span>
                                                            </button>
                                                            <div className="flex shrink-0 items-center gap-0.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setActivePanel(null);
                                                                        onNewChatInProject(project.project_id);
                                                                    }}
                                                                    title={`New chat in ${project.name}`}
                                                                    aria-label={`New chat in ${project.name}`}
                                                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/75 hover:text-[#810100]"
                                                                >
                                                                    <Plus className="size-3" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setEditingProjectId(project.project_id);
                                                                        setEditProjectName(project.name);
                                                                        setEditProjectDesc(project.description ?? '');
                                                                    }}
                                                                    title={`Rename ${project.name}`}
                                                                    aria-label={`Rename ${project.name}`}
                                                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/75 hover:text-[#810100]"
                                                                >
                                                                    <Pencil className="size-3" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setPendingDeleteProject(project)}
                                                                    title={`Delete ${project.name}`}
                                                                    aria-label={`Delete ${project.name}`}
                                                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/65 hover:text-[#810100]"
                                                                >
                                                                    <Trash2 className="size-3" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {project.conversations.length > 0 && (
                                                        <div className="space-y-0.5 border-t border-[#1B1717]/10 bg-[#F2F0E4]/85 p-1.5">
                                                            {project.conversations.map((conv) => renderConversationItem(conv, true))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {/* Compact Vertical Icon Sidebar Rail — All AI Assistant Menus Preserved */}
                <nav
                    aria-label="Minimized AI Assistant Sidebar"
                    className="flex w-12 flex-col items-center justify-between border-l border-[#1B1717]/15 bg-[#F2F0E4] py-3 shadow-[-4px_0_16px_rgba(27,23,23,0.08)]"
                >
                    <div className="flex flex-col items-center gap-1.5">
                        {/* 1. Expand AI Assistant (Floating Mode) */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActivePanel(null);
                                        onExpandFloating();
                                    }}
                                    aria-label="Expand AI Assistant"
                                    className="relative inline-flex size-10 items-center justify-center rounded-none bg-[#810100] text-[#EDEBDD] transition-colors hover:bg-[#630000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1717]"
                                >
                                    <PanelLeftOpen className="size-4" aria-hidden="true" />
                                    {hasUnread && (
                                        <span
                                            aria-label="Unread AI message"
                                            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#EDEBDD] ring-2 ring-[#810100]"
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Expand AI Assistant
                            </TooltipContent>
                        </Tooltip>

                        <div className="my-1 h-px w-6 bg-[#1B1717]/15" aria-hidden="true" />

                        {/* 2. New Conversation (Standalone — project_id = null) */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActivePanel(null);
                                        onNewStandaloneConversation();
                                    }}
                                    aria-label="New Conversation"
                                    className={iconBtnClass(false)}
                                >
                                    <SquarePen className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                New Conversation
                            </TooltipContent>
                        </Tooltip>

                        {/* 3. Search Conversations */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => togglePanel('search')}
                                    aria-label="Search Conversations"
                                    aria-pressed={activePanel === 'search'}
                                    className={iconBtnClass(activePanel === 'search')}
                                >
                                    <Search className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Search Conversations
                            </TooltipContent>
                        </Tooltip>

                        {/* 4. Projects */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => togglePanel('projects')}
                                    aria-label="Projects"
                                    aria-pressed={activePanel === 'projects'}
                                    className={iconBtnClass(activePanel === 'projects')}
                                >
                                    <Folder className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Projects ({workspace.projects.length})
                            </TooltipContent>
                        </Tooltip>

                        {/* 5. Pinned Chats */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => togglePanel('pinned')}
                                    aria-label="Pinned Chats"
                                    aria-pressed={activePanel === 'pinned'}
                                    className={iconBtnClass(activePanel === 'pinned')}
                                >
                                    <Pin className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Pinned Chats ({workspace.pinned.length})
                            </TooltipContent>
                        </Tooltip>

                        {/* 6. Recent Chats */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => togglePanel('recent')}
                                    aria-label="Recent Chats"
                                    aria-pressed={activePanel === 'recent'}
                                    className={iconBtnClass(activePanel === 'recent')}
                                >
                                    <Clock className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Recent Chats ({workspace.recent.length})
                            </TooltipContent>
                        </Tooltip>

                        <div className="my-1 h-px w-6 bg-[#1B1717]/15" aria-hidden="true" />

                        {/* 7. Full-Screen Workspace */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActivePanel(null);
                                        onOpenFullscreen();
                                    }}
                                    aria-label="Full-Screen Workspace"
                                    className={iconBtnClass(false)}
                                >
                                    <Maximize2 className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Full-Screen Workspace
                            </TooltipContent>
                        </Tooltip>

                        {/* 8. Download PDF */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    disabled={exportingPdf || !activeConversationId}
                                    onClick={() => void onExportPdf()}
                                    aria-label="Download PDF"
                                    className={cn(iconBtnClass(false), 'disabled:opacity-40')}
                                >
                                    {exportingPdf ? (
                                        <LoaderCircle className="size-4 animate-spin text-[#810100]" aria-hidden="true" />
                                    ) : (
                                        <Download className="size-4" aria-hidden="true" />
                                    )}
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                {activeConversationId ? 'Download Active Chat PDF' : 'Select a chat to export PDF'}
                            </TooltipContent>
                        </Tooltip>
                    </div>

                    {/* Bottom: Gemini Status Indicator & Close to Bubble */}
                    <div className="flex flex-col items-center gap-1.5">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span
                                    tabIndex={0}
                                    aria-label={geminiConfigured ? `Gemini connected: ${geminiModel}` : 'Gemini API key missing'}
                                    className="inline-flex size-8 items-center justify-center"
                                >
                                    <span className={cn('size-2.5', geminiConfigured ? 'bg-[#1F5E3B]' : 'bg-[#810100]')} />
                                </span>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                {geminiConfigured ? `Gemini Connected · ${geminiModel}` : 'Gemini API Key Missing'}
                            </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActivePanel(null);
                                        onCloseToBubble();
                                    }}
                                    aria-label="Close AI Sidebar"
                                    className={iconBtnClass(false)}
                                >
                                    <X className="size-4" aria-hidden="true" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="left" className={tooltipClass}>
                                Hide Sidebar
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </nav>
            </div>

            {/* Delete Project Confirmation Modal */}
            {pendingDeleteProject && (
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="rail-delete-project-title"
                    className="fixed inset-0 z-[10001] flex items-center justify-center bg-[#1B1717]/50 p-4"
                    onClick={() => setPendingDeleteProject(null)}
                >
                    <div
                        className="w-full max-w-md rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] p-5 text-[#1B1717] shadow-[0_12px_32px_rgba(27,23,23,0.28)]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 id="rail-delete-project-title" className="text-sm font-bold">
                            Delete Project &ldquo;{pendingDeleteProject.name}&rdquo;?
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#1B1717]/75">
                            The project folder will be removed, and all conversations inside it will remain preserved under{' '}
                            <strong>Recent Chats</strong>.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={deletingProject}
                                onClick={() => setPendingDeleteProject(null)}
                                className="rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-3.5 py-1.5 text-xs font-semibold"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deletingProject}
                                onClick={() => void confirmDeleteProject()}
                                className="rounded-none bg-[#810100] px-3.5 py-1.5 text-xs font-semibold text-[#EDEBDD] disabled:opacity-50"
                            >
                                {deletingProject ? 'Deleting...' : 'Delete Project'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </TooltipProvider>
    );
}
