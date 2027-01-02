<?php

namespace App\Services;

use App\Models\AssistantProject;
use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\GuardrailLog;
use App\Models\Lesson;
use App\Models\Track;
use App\Models\User;
use App\Models\UserAssessmentAttempt;
use App\Models\UserBadge;
use App\Models\UserLessonProgress;
use App\Models\UserTrackEnrollment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class DashboardAssistantService
{
    public function __construct(
        private readonly GeminiClient $gemini,
        private readonly GuardrailEngine $guardrail,
    ) {}

    /**
     * Handle a dashboard AI Assistant prompt using the existing GeminiClient & GuardrailEngine.
     *
     * @param  array<int, array{role: string, text: string}>  $history
     * @return array{reply: string, token_count: int, guardrail_triggered: bool, violation_type: ?string, model: string}
     */
    public function respond(
        User $user,
        string $roleContext,
        string $prompt,
        array $history = [],
        ?AssistantProject $project = null,
    ): array {
        // Enforce role authorization on context
        $effectiveRole = $this->resolveAuthorizedContext($user, $roleContext);

        // 1. Pre-LLM Guardrail inspection
        $violation = $this->guardrail->inspectUserPrompt($prompt);
        if ($violation !== null) {
            $this->auditGuardrailEvent(
                $user,
                $prompt,
                $violation['violation_type'],
                $violation['action_taken'],
                $violation['redirect_message'],
            );

            return [
                'reply' => $violation['redirect_message'],
                'token_count' => 0,
                'guardrail_triggered' => true,
                'violation_type' => $violation['violation_type'],
                'model' => $this->gemini->model(),
            ];
        }

        if (! $this->gemini->isConfigured()) {
            throw new RuntimeException('Gemini API key is not configured on the server.');
        }

        $systemInstruction = $this->buildSystemInstruction($user, $effectiveRole, $project);

        $contents = collect($history)
            ->take(-10)
            ->map(fn (array $item) => [
                'role' => $item['role'] === 'user' ? 'user' : 'model',
                'parts' => [['text' => $item['text']]],
            ])
            ->values()
            ->all();

        $contents[] = [
            'role' => 'user',
            'parts' => [['text' => $prompt]],
        ];

        try {
            $result = $this->gemini->generateContent($systemInstruction, $contents);
        } catch (Throwable $e) {
            Log::error('DashboardAssistantService Gemini call failed', [
                'user_id' => $user->user_id,
                'role_context' => $effectiveRole,
                'error' => $e->getMessage(),
            ]);

            throw new RuntimeException('Unable to reach the Gemini API right now. Please try again shortly.');
        }

        $rawReply = $result['text'] !== '' ? $result['text'] : 'I could not generate a response for that prompt. Please try rephrasing your question.';
        $tokenCount = $result['token_count'];

        // 2. Post-LLM Output Guardrail check
        $outputCheck = $this->guardrail->inspectAiOutput($rawReply);

        // Record telemetry if a reference lesson exists so token usage & guardrails are persisted
        $this->recordTelemetry(
            $user,
            $prompt,
            $outputCheck['text'],
            $tokenCount,
            $outputCheck['filtered'] ? $outputCheck['violation_type'] : null,
        );

        return [
            'reply' => $outputCheck['text'],
            'token_count' => $tokenCount,
            'guardrail_triggered' => $outputCheck['filtered'],
            'violation_type' => $outputCheck['violation_type'],
            'model' => $this->gemini->model(),
        ];
    }

    private function resolveAuthorizedContext(User $user, string $requestedContext): string
    {
        if ($requestedContext === 'admin' && $user->isAdmin()) {
            return 'admin';
        }

        if ($requestedContext === 'instructor' && ($user->isInstructor() || $user->isAdmin())) {
            return 'instructor';
        }

        return 'learner';
    }

    private function buildSystemInstruction(User $user, string $context, ?AssistantProject $project = null): string
    {
        $contextData = match ($context) {
            'admin' => $this->buildAdminContext(),
            'instructor' => $this->buildInstructorContext(),
            default => $this->buildLearnerContext($user),
        };

        $projectBlock = '';
        if ($project !== null) {
            $desc = $project->description ? "\nProject Description: {$project->description}" : '';
            $projectBlock = "\n\nACTIVE PROJECT WORKSPACE:\nProject Name: {$project->name}{$desc}\nTailor your guidance to this project workspace while maintaining all GuideSec rules.";
        }

        $roleGuidance = match ($context) {
            'admin' => 'You are assisting a GuideSec Platform Administrator. Help summarize platform activity, interpret guardrail logs, review user/role distribution, and analyze Gemini token consumption based strictly on the provided live metrics.',
            'instructor' => 'You are assisting a GuideSec Instructor & ICAIE Researcher. Help design Socratic Red Team and Blue Team curriculum, draft tiered Level 1-3 hint ideas, analyze hint dependency distribution, and interpret anonymized guardrail telemetry.',
            default => 'You are GuideSec AI Assistant for a Learner. Follow the strict "Guide, Don\'t Execute" Socratic method: explain cybersecurity concepts clearly, compare Red Team and Blue Team perspectives, help plan study paths, and recommend next lessons based on their real progress—never give direct assessment answers or weaponized payloads.',
        };

        return <<<PROMPT
{$roleGuidance}

STRICT PEDAGOGICAL & ETHICAL RULES:
1. Never execute commands, scan hosts, or generate weaponized exploit payloads.
2. Never reveal grading rubrics, API keys, or sensitive system configuration.
3. Keep answers concise, well-structured, and actionable for a clean workspace.
4. Match the user's language (English or Indonesian) naturally.

LIVE PLATFORM CONTEXT (Verified Backend Data):
{$contextData}{$projectBlock}
PROMPT;
    }

    private function buildLearnerContext(User $user): string
    {
        $enrollments = UserTrackEnrollment::where('user_id', $user->user_id)
            ->with('track:track_id,title,category')
            ->get();

        $progress = UserLessonProgress::where('user_id', $user->user_id)->get();
        $completed = $progress->where('status', 'completed')->count();
        $avgHint = $progress->isNotEmpty() ? round((float) $progress->avg('highest_hint_level'), 2) : 0.0;
        $badgesCount = UserBadge::where('user_id', $user->user_id)->count();
        $attemptsCount = UserAssessmentAttempt::where('user_id', $user->user_id)->count();

        $trackList = $enrollments->map(fn ($e) => "- {$e->track?->title} ({$e->track?->category}, status: {$e->status})")->implode("\n");
        if ($trackList === '') {
            $trackList = '- No enrolled tracks yet.';
        }

        $publishedTracks = Track::where('is_published', true)->pluck('title')->implode(', ');

        return <<<CTX
User: {$user->full_name} (Role: {$user->role}, Skill Level: {$user->skill_level})
Enrolled Tracks ({$enrollments->count()}):
{$trackList}
Completed Lessons: {$completed}
Average Hint Dependency: L{$avgHint} (0 to 3 scale)
Earned Badges: {$badgesCount}
Assessment Attempts: {$attemptsCount}
Available Published Tracks: {$publishedTracks}
CTX;
    }

    private function buildInstructorContext(): string
    {
        $tracksCount = Track::count();
        $publishedCount = Track::where('is_published', true)->count();
        $sessions = ChatSession::count();
        $messages = ChatMessage::count();
        $tokens = (int) ChatMessage::sum('token_count');
        $guardrails = GuardrailLog::count();

        $violationBreakdown = GuardrailLog::select('violation_type', DB::raw('COUNT(*) as total'))
            ->groupBy('violation_type')
            ->get()
            ->map(fn ($row) => "{$row->violation_type}: {$row->total}")
            ->implode(', ');

        $hintBreakdown = UserLessonProgress::select('highest_hint_level', DB::raw('COUNT(*) as total'))
            ->groupBy('highest_hint_level')
            ->orderBy('highest_hint_level')
            ->get()
            ->map(fn ($row) => "L{$row->highest_hint_level}: {$row->total}")
            ->implode(', ');

        return <<<CTX
Tracks: {$tracksCount} total ({$publishedCount} published)
AI Chat Sessions: {$sessions}
Total Chat Messages: {$messages}
Gemini Tokens Consumed: {$tokens}
Guardrail Interceptions: {$guardrails} ({$violationBreakdown})
Hint Dependency Distribution: {$hintBreakdown}
CTX;
    }

    private function buildAdminContext(): string
    {
        $totalUsers = User::count();
        $roles = User::select('role', DB::raw('COUNT(*) as total'))
            ->groupBy('role')
            ->get()
            ->map(fn ($row) => "{$row->role}: {$row->total}")
            ->implode(', ');
        $totalTracks = Track::count();
        $totalTokens = (int) ChatMessage::sum('token_count');
        $guardrailLogs = GuardrailLog::count();
        $model = $this->gemini->model();

        return <<<CTX
Total Users: {$totalUsers} ({$roles})
Total Tracks: {$totalTracks}
Gemini Model: {$model}
Gemini Tokens Logged: {$totalTokens}
Total Guardrail Events: {$guardrailLogs}
CTX;
    }

    private function resolveAuditSession(User $user): ?ChatSession
    {
        $existing = ChatSession::where('user_id', $user->user_id)
            ->whereNull('ended_at')
            ->latest('started_at')
            ->first();

        if ($existing) {
            return $existing;
        }

        $lesson = Lesson::query()->first();
        if (! $lesson) {
            return null;
        }

        return ChatSession::create([
            'user_id' => $user->user_id,
            'lesson_id' => $lesson->lesson_id,
            'started_at' => now(),
        ]);
    }

    private function auditGuardrailEvent(
        User $user,
        string $prompt,
        string $violationType,
        string $actionTaken,
        string $redirectMessage,
    ): void {
        $session = $this->resolveAuditSession($user);
        if (! $session) {
            return;
        }

        $userMsg = ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'user',
            'message_text' => $prompt,
            'hint_level_used' => null,
            'token_count' => 0,
        ]);

        $this->guardrail->logViolation($session, $userMsg, $violationType, $actionTaken);

        ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'ai_mentor',
            'message_text' => $redirectMessage,
            'hint_level_used' => null,
            'token_count' => 0,
        ]);
    }

    private function recordTelemetry(
        User $user,
        string $prompt,
        string $reply,
        int $tokenCount,
        ?string $outputViolationType,
    ): void {
        $session = $this->resolveAuditSession($user);
        if (! $session) {
            return;
        }

        ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'user',
            'message_text' => $prompt,
            'hint_level_used' => null,
            'token_count' => 0,
        ]);

        $aiMsg = ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'ai_mentor',
            'message_text' => $reply,
            'hint_level_used' => null,
            'token_count' => $tokenCount,
        ]);

        if ($outputViolationType !== null) {
            $this->guardrail->logViolation($session, $aiMsg, $outputViolationType, 'filtered_output');
        }
    }
}
