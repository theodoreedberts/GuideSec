import { cn } from '@/lib/utils';
import {
    Check,
    ChevronDown,
    ChevronRight,
    Folder,
    FolderMinus,
    FolderOpen,
    FolderPlus,
    MessageSquare,
    MoreHorizontal,
    Pencil,
    Pin,
    PinOff,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

export interface WorkspaceConversation {
    conversation_id: string;
    project_id: string | null;
    context: string;
    title: string;
    is_pinned: boolean;
    pinned_at: string | null;
    last_message_at: string | null;
}

export interface WorkspaceProject {
    project_id: string;
    name: string;
    description: string | null;
    conversations: WorkspaceConversation[];
}

export interface WorkspaceData {
    projects: WorkspaceProject[];
    pinned: WorkspaceConversation[];
    recent: WorkspaceConversation[];
}

interface AssistantWorkspaceSidebarProps {
    workspace: WorkspaceData;
    activeConversationId: string | null;
    activeProjectId: string | null;
    geminiConfigured: boolean;
    geminiModel: string;
    sidebarOpen: boolean;
    onNewConversation: (projectId: string | null) => void;
    onSelectConversation: (conversation: WorkspaceConversation) => void;
    onSelectProject: (project: WorkspaceProject | null) => void;
    onCreateProject: (name: string, description: string) => Promise<void>;
    onRenameProject: (projectId: string, name: string, description: string) => Promise<void>;
    onDeleteProject: (projectId: string) => Promise<void>;
    onTogglePin: (conversationId: string) => Promise<void>;
    onMoveConversation: (conversationId: string, projectId: string | null) => Promise<void>;
    onDeleteConversation: (conversationId: string) => Promise<void>;
}

export function AssistantWorkspaceSidebar({
    workspace,
    activeConversationId,
    activeProjectId,
    geminiConfigured,
    geminiModel,
    sidebarOpen,
    onNewConversation,
    onSelectConversation,
    onSelectProject,
    onCreateProject,
    onRenameProject,
    onDeleteProject,
    onTogglePin,
    onMoveConversation,
    onDeleteConversation,
}: AssistantWorkspaceSidebarProps) {
    const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
    const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(null);
    const [showCreateProject, setShowCreateProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [newProjectDesc, setNewProjectDesc] = useState('');
    const [creatingProject, setCreatingProject] = useState(false);

    const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
    const [editProjectName, setEditProjectName] = useState('');
    const [editProjectDesc, setEditProjectDesc] = useState('');

    const [pendingDeleteProject, setPendingDeleteProject] = useState<WorkspaceProject | null>(null);
    const [deletingProject, setDeletingProject] = useState(false);

    const [movingConversationId, setMovingConversationId] = useState<string | null>(null);

    const menuContainerRef = useRef<HTMLDivElement>(null);

    // Dismiss project dropdown on outside click or Escape key
    useEffect(() => {
        if (!openProjectMenuId) return;

        const handleMouseDown = (e: MouseEvent) => {
            if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
                setOpenProjectMenuId(null);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopImmediatePropagation();
                setOpenProjectMenuId(null);
            }
        };

        document.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [openProjectMenuId]);

    // Dismiss delete confirmation dialog on Escape key
    useEffect(() => {
        if (!pendingDeleteProject) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopImmediatePropagation();
                setPendingDeleteProject(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [pendingDeleteProject]);

    const toggleExpand = (projectId: string) => {
        setExpandedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
    };

    const ensureExpanded = (projectId: string) => {
        setExpandedProjects((prev) => ({ ...prev, [projectId]: true }));
    };

    const handleCreateSubmit = async (e: FormEvent) => {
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

    const startEditing = (project: WorkspaceProject) => {
        setOpenProjectMenuId(null);
        setEditingProjectId(project.project_id);
        setEditProjectName(project.name);
        setEditProjectDesc(project.description ?? '');
    };

    const handleRenameSubmit = async (e: FormEvent, projectId: string) => {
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

    const renderConversationRow = (conv: WorkspaceConversation, inProject = false) => {
        const isActive = conv.conversation_id === activeConversationId;
        const isMoving = movingConversationId === conv.conversation_id;

        return (
            <div key={`${inProject ? 'proj' : 'list'}-${conv.conversation_id}`} className="group">
                <div
                    className={cn(
                        'flex items-center justify-between gap-1.5 border px-2.5 py-2 text-xs transition-colors',
                        isActive
                            ? 'border-[#810100] bg-[#EDEBDD] font-semibold text-[#810100]'
                            : 'border-transparent text-[#1B1717] hover:border-[#1B1717]/15 hover:bg-[#EDEBDD]/70',
                    )}
                >
                    <button
                        type="button"
                        onClick={() => onSelectConversation(conv)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        title={conv.title}
                    >
                        <MessageSquare className="size-3.5 shrink-0 opacity-65" />
                        <span className="truncate">{conv.title}</span>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5 opacity-80 group-hover:opacity-100">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                void onTogglePin(conv.conversation_id);
                            }}
                            title={conv.is_pinned ? 'Unpin conversation' : 'Pin conversation'}
                            aria-label={conv.is_pinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`}
                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 transition-colors hover:text-[#810100]"
                        >
                            {conv.is_pinned ? <PinOff className="size-3" /> : <Pin className="size-3" />}
                        </button>

                        {inProject ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    void onMoveConversation(conv.conversation_id, null);
                                }}
                                title="Remove from project"
                                aria-label={`Remove ${conv.title} from project`}
                                className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 transition-colors hover:text-[#810100]"
                            >
                                <FolderMinus className="size-3" />
                            </button>
                        ) : (
                            workspace.projects.length > 0 && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMovingConversationId(isMoving ? null : conv.conversation_id);
                                    }}
                                    title="Move to project"
                                    aria-label={`Move ${conv.title} to project`}
                                    className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 transition-colors hover:text-[#810100]"
                                >
                                    <FolderPlus className="size-3" />
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                void onDeleteConversation(conv.conversation_id);
                            }}
                            title="Delete conversation"
                            aria-label={`Delete ${conv.title}`}
                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/60 transition-colors hover:text-[#810100]"
                        >
                            <Trash2 className="size-3" />
                        </button>
                    </div>
                </div>

                {isMoving && (
                    <div className="mt-1 flex items-center gap-1.5 border border-[#1B1717]/20 bg-[#EDEBDD] p-2">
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

    return (
        <>
            <aside
                aria-label="AI Workspace Navigation"
                className={cn(
                    'flex w-[290px] shrink-0 flex-col border-r border-[#1B1717]/15 bg-[#F2F0E4] text-[#1B1717]',
                    sidebarOpen ? 'absolute inset-y-0 left-0 z-20 shadow-[4px_0_18px_rgba(27,23,23,0.16)] lg:static lg:shadow-none' : 'hidden lg:flex',
                )}
            >
                {/* 1. Global New Conversation — ALWAYS creates standalone chat (project_id = null) */}
                <div className="shrink-0 border-b border-[#1B1717]/15 p-3.5">
                    <button
                        type="button"
                        onClick={() => onNewConversation(null)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-none bg-[#810100] px-3 py-2 text-xs font-semibold text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                    >
                        <Plus className="size-3.5" />
                        New Conversation
                    </button>
                </div>

                {/* Independently Scrollable Sidebar Body */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3.5 py-4">
                    {/* 2. Projects */}
                    <section aria-label="Projects" className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold tracking-wider text-[#1B1717]/60 uppercase">Projects</span>
                            <button
                                type="button"
                                onClick={() => setShowCreateProject((prev) => !prev)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#810100] transition-colors hover:underline"
                            >
                                <FolderPlus className="size-3" />
                                Create Project
                            </button>
                        </div>

                        {showCreateProject && (
                            <form onSubmit={handleCreateSubmit} className="space-y-2 border border-[#1B1717]/20 bg-[#EDEBDD] p-2.5">
                                <input
                                    type="text"
                                    required
                                    maxLength={120}
                                    value={newProjectName}
                                    onChange={(e) => setNewProjectName(e.target.value)}
                                    placeholder="Project name..."
                                    aria-label="Project name"
                                    className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2.5 py-1.5 text-xs text-[#1B1717] focus:border-[#810100] focus:outline-none"
                                />
                                <textarea
                                    rows={2}
                                    maxLength={1000}
                                    value={newProjectDesc}
                                    onChange={(e) => setNewProjectDesc(e.target.value)}
                                    placeholder="Optional project context..."
                                    aria-label="Project description"
                                    className="w-full rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] px-2.5 py-1.5 text-xs text-[#1B1717] focus:border-[#810100] focus:outline-none"
                                />
                                <div className="flex justify-end gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateProject(false)}
                                        className="rounded-none border border-[#1B1717]/20 px-2.5 py-1 text-[11px] font-medium text-[#1B1717] hover:bg-[#F2F0E4]"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={creatingProject || !newProjectName.trim()}
                                        className="rounded-none bg-[#810100] px-2.5 py-1 text-[11px] font-semibold text-[#EDEBDD] hover:bg-[#630000] disabled:opacity-50"
                                    >
                                        Create
                                    </button>
                                </div>
                            </form>
                        )}

                        {workspace.projects.length === 0 ? (
                            <p className="px-1 text-[11px] text-[#1B1717]/55">No projects yet. Group related chats by topic or track.</p>
                        ) : (
                            <div className="space-y-1.5">
                                {workspace.projects.map((project) => {
                                    const isExpanded = Boolean(expandedProjects[project.project_id]);
                                    const isSelected = activeProjectId === project.project_id;
                                    const isEditing = editingProjectId === project.project_id;
                                    const isMenuOpen = openProjectMenuId === project.project_id;

                                    return (
                                        <div key={project.project_id} className="relative border border-[#1B1717]/12 bg-[#EDEBDD]/45">
                                            {isEditing ? (
                                                <form onSubmit={(e) => void handleRenameSubmit(e, project.project_id)} className="space-y-1.5 p-2">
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
                                                            aria-label="Cancel rename"
                                                            className="inline-flex size-6 items-center justify-center border border-[#1B1717]/20 text-[#1B1717]"
                                                        >
                                                            <X className="size-3" />
                                                        </button>
                                                        <button
                                                            type="submit"
                                                            aria-label="Save project name"
                                                            className="inline-flex size-6 items-center justify-center bg-[#810100] text-[#EDEBDD]"
                                                        >
                                                            <Check className="size-3" />
                                                        </button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <div
                                                    className={cn(
                                                        'flex items-center justify-between gap-1 px-1.5 py-1.5 text-xs',
                                                        isSelected && 'bg-[#EDEBDD] font-semibold text-[#810100]',
                                                    )}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleExpand(project.project_id)}
                                                        aria-label={isExpanded ? `Collapse ${project.name}` : `Expand ${project.name}`}
                                                        className="inline-flex size-6 shrink-0 items-center justify-center text-[#1B1717]/65 hover:text-[#810100]"
                                                    >
                                                        {isExpanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            ensureExpanded(project.project_id);
                                                            onSelectProject(project);
                                                        }}
                                                        className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left"
                                                    >
                                                        {isExpanded ? (
                                                            <FolderOpen className="size-3.5 shrink-0 text-[#810100]" />
                                                        ) : (
                                                            <Folder className="size-3.5 shrink-0 text-[#1B1717]/70" />
                                                        )}
                                                        <span className="truncate">{project.name}</span>
                                                        <span className="ml-auto shrink-0 font-mono text-[10px] text-[#1B1717]/50">
                                                            {project.conversations.length}
                                                        </span>
                                                    </button>

                                                    <div ref={isMenuOpen ? menuContainerRef : undefined} className="relative shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenProjectMenuId(isMenuOpen ? null : project.project_id);
                                                            }}
                                                            aria-haspopup="menu"
                                                            aria-expanded={isMenuOpen}
                                                            aria-label={`Project actions for ${project.name}`}
                                                            title="Project actions"
                                                            className="inline-flex size-6 items-center justify-center text-[#1B1717]/70 transition-colors hover:bg-[#F2F0E4] hover:text-[#810100]"
                                                        >
                                                            <MoreHorizontal className="size-3.5" />
                                                        </button>

                                                        {isMenuOpen && (
                                                            <div
                                                                role="menu"
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="absolute top-7 right-0 z-50 w-44 rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] py-1 shadow-[0_6px_18px_rgba(27,23,23,0.18)]"
                                                            >
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    onClick={() => {
                                                                        setOpenProjectMenuId(null);
                                                                        ensureExpanded(project.project_id);
                                                                        onSelectProject(project);
                                                                    }}
                                                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#1B1717] hover:bg-[#EDEBDD] hover:text-[#810100]"
                                                                >
                                                                    <FolderOpen className="size-3.5" />
                                                                    Open Project
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    onClick={() => {
                                                                        setOpenProjectMenuId(null);
                                                                        ensureExpanded(project.project_id);
                                                                        onNewConversation(project.project_id);
                                                                    }}
                                                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#1B1717] hover:bg-[#EDEBDD] hover:text-[#810100]"
                                                                >
                                                                    <Plus className="size-3.5" />
                                                                    New Chat in Project
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    onClick={() => startEditing(project)}
                                                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#1B1717] hover:bg-[#EDEBDD] hover:text-[#810100]"
                                                                >
                                                                    <Pencil className="size-3.5" />
                                                                    Rename Project
                                                                </button>
                                                                <div className="my-1 border-t border-[#1B1717]/12" />
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    onClick={() => {
                                                                        setOpenProjectMenuId(null);
                                                                        setPendingDeleteProject(project);
                                                                    }}
                                                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-[#810100] hover:bg-[#EDEBDD]"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                    Delete Project
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {isExpanded && (
                                                <div className="space-y-0.5 border-t border-[#1B1717]/10 bg-[#F2F0E4]/70 p-1.5">
                                                    {project.conversations.length === 0 ? (
                                                        <div className="px-2 py-1 text-[11px] text-[#1B1717]/50">
                                                            No conversations in this project.
                                                        </div>
                                                    ) : (
                                                        project.conversations.map((conv) => renderConversationRow(conv, true))
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* 3. Pinned */}
                    <section aria-label="Pinned Chats" className="space-y-1.5 border-t border-[#1B1717]/12 pt-4">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold tracking-wider text-[#1B1717]/60 uppercase">Pinned</span>
                            {workspace.pinned.length > 0 && (
                                <span className="font-mono text-[10px] text-[#1B1717]/50">{workspace.pinned.length}</span>
                            )}
                        </div>
                        {workspace.pinned.length === 0 ? (
                            <p className="px-1 text-[11px] text-[#1B1717]/55">No pinned chats yet.</p>
                        ) : (
                            <div className="space-y-0.5">{workspace.pinned.map((conv) => renderConversationRow(conv, false))}</div>
                        )}
                    </section>

                    {/* 4. Recent Chats */}
                    <section aria-label="Recent Chats" className="space-y-1.5 border-t border-[#1B1717]/12 pt-4">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold tracking-wider text-[#1B1717]/60 uppercase">Recent Chats</span>
                            {workspace.recent.length > 0 && (
                                <span className="font-mono text-[10px] text-[#1B1717]/50">{workspace.recent.length}</span>
                            )}
                        </div>
                        {workspace.recent.length === 0 ? (
                            <p className="px-1 text-[11px] text-[#1B1717]/55">Start a conversation to build your history.</p>
                        ) : (
                            <div className="space-y-0.5">{workspace.recent.map((conv) => renderConversationRow(conv, false))}</div>
                        )}
                    </section>
                </div>

                {/* 5. Gemini Status */}
                <div className="shrink-0 border-t border-[#1B1717]/15 bg-[#EDEBDD]/60 px-4 py-3 text-[11px]">
                    <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1B1717]">Gemini Status</span>
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 font-semibold',
                                geminiConfigured ? 'text-[#1F5E3B]' : 'text-[#810100]',
                            )}
                        >
                            <span className={cn('inline-block size-1.5', geminiConfigured ? 'bg-[#1F5E3B]' : 'bg-[#810100]')} />
                            {geminiConfigured ? 'Connected' : 'Missing Key'}
                        </span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[#1B1717]/65">{geminiModel}</div>
                </div>
            </aside>

            {/* In-App Delete Project Confirmation Modal */}
            {pendingDeleteProject && (
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-project-title"
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#1B1717]/50 p-4"
                    onClick={() => setPendingDeleteProject(null)}
                >
                    <div
                        className="w-full max-w-md rounded-none border border-[#1B1717]/25 bg-[#F2F0E4] p-5 text-[#1B1717] shadow-[0_12px_32px_rgba(27,23,23,0.28)]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 id="delete-project-title" className="text-sm font-bold text-[#1B1717]">
                            Delete Project &ldquo;{pendingDeleteProject.name}&rdquo;?
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#1B1717]/75">
                            The project folder will be removed, and all conversations inside it will remain safely preserved under{' '}
                            <strong>Recent Chats</strong>.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={deletingProject}
                                onClick={() => setPendingDeleteProject(null)}
                                className="rounded-none border border-[#1B1717]/25 bg-[#EDEBDD] px-3.5 py-1.5 text-xs font-semibold text-[#1B1717] hover:bg-[#E3E0CE]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deletingProject}
                                onClick={() => void confirmDeleteProject()}
                                className="rounded-none bg-[#810100] px-3.5 py-1.5 text-xs font-semibold text-[#EDEBDD] hover:bg-[#630000] disabled:opacity-50"
                            >
                                {deletingProject ? 'Deleting...' : 'Delete Project'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
