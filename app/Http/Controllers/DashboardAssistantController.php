<?php

namespace App\Http\Controllers;

use App\Models\AssistantConversation;
use App\Models\AssistantMessage;
use App\Models\AssistantProject;
use App\Models\User;
use App\Services\ConversationPdfService;
use App\Services\DashboardAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use RuntimeException;

class DashboardAssistantController extends Controller
{
    public function workspace(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $user = $request->user();
        $context = $validated['context'];
        $this->authorizeContext($user, $context);

        return response()->json($this->buildWorkspacePayload($user, $context));
    }

    public function showConversation(Request $request, AssistantConversation $conversation): JsonResponse
    {
        $this->authorizeConversation($request->user(), $conversation);

        $conversation->load(['project:project_id,name,description', 'messages']);

        return response()->json([
            'conversation' => $this->serializeConversation($conversation),
            'messages' => $conversation->messages->map(fn (AssistantMessage $m) => $this->serializeMessage($m))->values(),
        ]);
    }

    public function exportPdf(
        Request $request,
        AssistantConversation $conversation,
        ConversationPdfService $pdfService,
    ): Response {
        $this->authorizeConversation($request->user(), $conversation);

        return $pdfService->download($conversation);
    }

    public function createConversation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
            'project_id' => ['nullable', 'uuid'],
            'title' => ['nullable', 'string', 'max:160'],
        ]);

        $user = $request->user();
        $context = $validated['context'];
        $this->authorizeContext($user, $context);

        $projectId = null;
        if (! empty($validated['project_id'])) {
            $project = AssistantProject::where('project_id', $validated['project_id'])
                ->where('user_id', $user->user_id)
                ->firstOrFail();
            $projectId = $project->project_id;
        }

        $conversation = AssistantConversation::create([
            'user_id' => $user->user_id,
            'project_id' => $projectId,
            'context' => $context,
            'title' => $validated['title'] ?: 'New Conversation',
            'is_pinned' => false,
            'last_message_at' => now(),
        ]);

        return response()->json([
            'conversation' => $this->serializeConversation($conversation),
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ], 201);
    }

    public function togglePin(Request $request, AssistantConversation $conversation): JsonResponse
    {
        $user = $request->user();
        $this->authorizeConversation($user, $conversation);

        $nextPinned = ! $conversation->is_pinned;
        $conversation->update([
            'is_pinned' => $nextPinned,
            'pinned_at' => $nextPinned ? now() : null,
        ]);

        return response()->json([
            'conversation' => $this->serializeConversation($conversation->fresh()),
            'workspace' => $this->buildWorkspacePayload($user, $conversation->context),
        ]);
    }

    public function moveConversation(Request $request, AssistantConversation $conversation): JsonResponse
    {
        $user = $request->user();
        $this->authorizeConversation($user, $conversation);

        $validated = $request->validate([
            'project_id' => ['nullable', 'uuid'],
        ]);

        $projectId = null;
        if (! empty($validated['project_id'])) {
            $project = AssistantProject::where('project_id', $validated['project_id'])
                ->where('user_id', $user->user_id)
                ->first();

            if (! $project) {
                abort(403, 'Unauthorized project.');
            }
            $projectId = $project->project_id;
        }

        $conversation->update(['project_id' => $projectId]);

        return response()->json([
            'conversation' => $this->serializeConversation($conversation->fresh()),
            'workspace' => $this->buildWorkspacePayload($user, $conversation->context),
        ]);
    }

    public function deleteConversation(Request $request, AssistantConversation $conversation): JsonResponse
    {
        $user = $request->user();
        $this->authorizeConversation($user, $conversation);

        $context = $conversation->context;
        $conversation->delete();

        return response()->json([
            'status' => 'deleted',
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ]);
    }

    public function storeProject(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'context' => ['nullable', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $user = $request->user();
        $context = $validated['context'] ?? 'learner';
        $this->authorizeContext($user, $context);

        $project = AssistantProject::create([
            'user_id' => $user->user_id,
            'name' => trim($validated['name']),
            'description' => isset($validated['description']) ? trim($validated['description']) : null,
        ]);

        return response()->json([
            'project' => [
                'project_id' => $project->project_id,
                'name' => $project->name,
                'description' => $project->description,
                'conversations' => [],
            ],
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ], 201);
    }

    public function updateProject(Request $request, AssistantProject $project): JsonResponse
    {
        $user = $request->user();
        $this->authorizeProject($user, $project);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'context' => ['nullable', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $context = $validated['context'] ?? 'learner';
        $this->authorizeContext($user, $context);

        $project->update([
            'name' => trim($validated['name']),
            'description' => array_key_exists('description', $validated)
                ? ($validated['description'] !== null ? trim($validated['description']) : null)
                : $project->description,
        ]);

        return response()->json([
            'project' => [
                'project_id' => $project->project_id,
                'name' => $project->name,
                'description' => $project->description,
            ],
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ]);
    }

    public function deleteProject(Request $request, AssistantProject $project): JsonResponse
    {
        $user = $request->user();
        $this->authorizeProject($user, $project);

        $context = $request->query('context', 'learner');
        if (! in_array($context, ['learner', 'instructor', 'admin'], true)) {
            $context = 'learner';
        }
        $this->authorizeContext($user, $context);

        // Detach conversations cleanly before deleting the project (never delete conversations)
        AssistantConversation::where('project_id', $project->project_id)
            ->where('user_id', $user->user_id)
            ->update(['project_id' => null]);

        $project->delete();

        return response()->json([
            'status' => 'deleted',
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ]);
    }

    public function send(Request $request, DashboardAssistantService $assistant): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:2000'],
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
            'conversation_id' => ['nullable', 'uuid'],
            'project_id' => ['nullable', 'uuid'],
        ]);

        $user = $request->user();
        $context = $validated['context'];
        $this->authorizeContext($user, $context);

        $conversation = null;
        if (! empty($validated['conversation_id'])) {
            $conversation = AssistantConversation::where('conversation_id', $validated['conversation_id'])->first();
            if (! $conversation) {
                abort(404, 'Conversation not found.');
            }
            $this->authorizeConversation($user, $conversation);
        }

        $project = null;
        if ($conversation?->project_id) {
            $project = AssistantProject::where('project_id', $conversation->project_id)
                ->where('user_id', $user->user_id)
                ->first();
        } elseif (! empty($validated['project_id'])) {
            $project = AssistantProject::where('project_id', $validated['project_id'])
                ->where('user_id', $user->user_id)
                ->first();
            if (! $project) {
                abort(403, 'Unauthorized project.');
            }
        }

        if (! $conversation) {
            $conversation = AssistantConversation::create([
                'user_id' => $user->user_id,
                'project_id' => $project?->project_id,
                'context' => $context,
                'title' => $this->makeTitle($validated['message']),
                'is_pinned' => false,
                'last_message_at' => now(),
            ]);
        } elseif ($conversation->title === 'New Conversation') {
            $conversation->update(['title' => $this->makeTitle($validated['message'])]);
        }

        $history = $conversation->messages()
            ->orderByDesc('created_at')
            ->limit(12)
            ->get()
            ->reverse()
            ->map(fn (AssistantMessage $m) => [
                'role' => $m->role,
                'text' => $m->content,
            ])
            ->values()
            ->all();

        try {
            $result = $assistant->respond($user, $context, $validated['message'], $history, $project);
        } catch (RuntimeException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'conversation_id' => $conversation->conversation_id,
            ], 503);
        }

        $userMsg = AssistantMessage::create([
            'conversation_id' => $conversation->conversation_id,
            'role' => 'user',
            'content' => $validated['message'],
            'token_count' => 0,
            'guardrail_triggered' => false,
        ]);

        $aiMsg = AssistantMessage::create([
            'conversation_id' => $conversation->conversation_id,
            'role' => 'assistant',
            'content' => $result['reply'],
            'token_count' => $result['token_count'],
            'guardrail_triggered' => $result['guardrail_triggered'],
            'violation_type' => $result['violation_type'],
        ]);

        $conversation->update(['last_message_at' => now()]);

        return response()->json([
            'conversation_id' => $conversation->conversation_id,
            'conversation' => $this->serializeConversation($conversation->fresh()),
            'user_message' => $this->serializeMessage($userMsg),
            'assistant_message' => $this->serializeMessage($aiMsg),
            'reply' => $result['reply'],
            'token_count' => $result['token_count'],
            'guardrail_triggered' => $result['guardrail_triggered'],
            'violation_type' => $result['violation_type'],
            'model' => $result['model'],
            'timestamp' => now()->toISOString(),
            'workspace' => $this->buildWorkspacePayload($user, $context),
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $request->session()->forget("dashboard_assistant_history_{$validated['context']}");

        return response()->json(['status' => 'cleared']);
    }

    private function authorizeContext(User $user, string $context): void
    {
        if ($context === 'admin' && ! $user->isAdmin()) {
            abort(403, 'Unauthorized assistant context.');
        }

        if ($context === 'instructor' && ! $user->isInstructor() && ! $user->isAdmin()) {
            abort(403, 'Unauthorized assistant context.');
        }
    }

    private function authorizeConversation(User $user, AssistantConversation $conversation): void
    {
        if ($conversation->user_id !== $user->user_id) {
            abort(403, 'You do not have access to this conversation.');
        }
    }

    private function authorizeProject(User $user, AssistantProject $project): void
    {
        if ($project->user_id !== $user->user_id) {
            abort(403, 'You do not have access to this project.');
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildWorkspacePayload(User $user, string $context): array
    {
        $allConversations = AssistantConversation::where('user_id', $user->user_id)
            ->where('context', $context)
            ->orderByDesc('last_message_at')
            ->get();

        $projects = AssistantProject::where('user_id', $user->user_id)
            ->orderByDesc('created_at')
            ->get()
            ->map(function (AssistantProject $project) use ($allConversations) {
                $projectChats = $allConversations
                    ->where('project_id', $project->project_id)
                    ->sortByDesc(fn (AssistantConversation $c) => ($c->is_pinned ? '1' : '0').($c->last_message_at?->timestamp ?? 0))
                    ->map(fn (AssistantConversation $c) => $this->serializeConversation($c))
                    ->values();

                return [
                    'project_id' => $project->project_id,
                    'name' => $project->name,
                    'description' => $project->description,
                    'conversations' => $projectChats,
                ];
            })
            ->values();

        // Pinned section: all pinned conversations (no duplicates with Recent Chats)
        $pinned = $allConversations
            ->where('is_pinned', true)
            ->sortByDesc(fn (AssistantConversation $c) => $c->pinned_at?->timestamp ?? $c->last_message_at?->timestamp ?? 0)
            ->map(fn (AssistantConversation $c) => $this->serializeConversation($c))
            ->values();

        // Recent Chats: unpinned conversations outside projects
        $recent = $allConversations
            ->where('is_pinned', false)
            ->whereNull('project_id')
            ->map(fn (AssistantConversation $c) => $this->serializeConversation($c))
            ->values();

        return [
            'projects' => $projects,
            'pinned' => $pinned,
            'recent' => $recent,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeConversation(AssistantConversation $c): array
    {
        return [
            'conversation_id' => $c->conversation_id,
            'project_id' => $c->project_id,
            'context' => $c->context,
            'title' => $c->title,
            'is_pinned' => $c->is_pinned,
            'pinned_at' => $c->pinned_at?->toISOString(),
            'last_message_at' => $c->last_message_at?->toISOString(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeMessage(AssistantMessage $m): array
    {
        return [
            'id' => $m->message_id,
            'role' => $m->role,
            'text' => $m->content,
            'tokenCount' => $m->token_count,
            'guardrailTriggered' => $m->guardrail_triggered,
            'violationType' => $m->violation_type,
            'createdAt' => $m->created_at?->toISOString(),
        ];
    }

    private function makeTitle(string $prompt): string
    {
        $clean = trim(preg_replace('/\s+/', ' ', $prompt) ?? $prompt);

        return mb_strimwidth($clean !== '' ? $clean : 'New Conversation', 0, 72, '...');
    }
}
