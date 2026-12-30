<?php

namespace App\Services;

use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\Lesson;
use App\Models\User;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\Log;
use Throwable;

class AiMentorService
{
    public function __construct(
        private readonly GeminiClient $gemini,
        private readonly GuardrailEngine $guardrail,
    ) {}

    public function getOrCreateActiveSession(User $user, Lesson $lesson): ChatSession
    {
        $session = ChatSession::where('user_id', $user->user_id)
            ->where('lesson_id', $lesson->lesson_id)
            ->whereNull('ended_at')
            ->latest('started_at')
            ->first();

        if (! $session) {
            $session = ChatSession::create([
                'user_id' => $user->user_id,
                'lesson_id' => $lesson->lesson_id,
                'started_at' => now(),
            ]);
        }

        return $session;
    }

    /**
     * Process a learner message through the Guardrail Engine and Gemini Socratic Mentor.
     *
     * @return array{user_message: ChatMessage, ai_message: ChatMessage, guardrail_triggered: bool, violation_type: ?string, used_fallback: bool}
     */
    public function respond(
        User $user,
        Lesson $lesson,
        ChatSession $session,
        string $userText,
        ?int $requestedHintLevel = null,
    ): array {
        $hintLevel = $requestedHintLevel !== null ? max(1, min(3, $requestedHintLevel)) : null;

        // Ensure lesson progress row exists and tracks highest hint level
        $progress = UserLessonProgress::firstOrCreate(
            [
                'user_id' => $user->user_id,
                'lesson_id' => $lesson->lesson_id,
            ],
            [
                'status' => 'in_progress',
                'highest_hint_level' => 0,
            ]
        );

        if ($progress->status === 'not_started') {
            $progress->status = 'in_progress';
        }
        if ($hintLevel !== null && $hintLevel > $progress->highest_hint_level) {
            $progress->highest_hint_level = $hintLevel;
        }
        $progress->save();

        // 1. Persist learner message
        $userMessage = ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'user',
            'message_text' => $userText,
            'hint_level_used' => $hintLevel,
            'token_count' => 0,
        ]);

        // 2. Pre-LLM Guardrail check
        $violation = $this->guardrail->inspectUserPrompt($userText);
        if ($violation !== null) {
            $this->guardrail->logViolation(
                $session,
                $userMessage,
                $violation['violation_type'],
                $violation['action_taken'],
            );

            $aiMessage = ChatMessage::create([
                'session_id' => $session->session_id,
                'sender_type' => 'ai_mentor',
                'message_text' => $violation['redirect_message'],
                'hint_level_used' => null,
                'token_count' => 0,
            ]);

            return [
                'user_message' => $userMessage,
                'ai_message' => $aiMessage,
                'guardrail_triggered' => true,
                'violation_type' => $violation['violation_type'],
                'used_fallback' => false,
            ];
        }

        // 3. Call Gemini API (or structured Socratic fallback if GEMINI_API_KEY is not set)
        $lesson->loadMissing('module.track');
        $usedFallback = false;
        $tokenCount = 0;

        if ($this->gemini->isConfigured()) {
            try {
                $systemInstruction = $this->buildSystemInstruction($user, $lesson, $hintLevel);
                $history = $this->buildConversationHistory($session);

                $result = $this->gemini->generateContent($systemInstruction, $history);
                $replyText = $result['text'] !== '' ? $result['text'] : $this->buildFallbackReply($lesson, $hintLevel, false);
                $tokenCount = $result['token_count'];
            } catch (Throwable $e) {
                Log::error('AiMentorService Gemini call failed', ['error' => $e->getMessage()]);
                $replyText = $this->buildFallbackReply($lesson, $hintLevel, true);
                $usedFallback = true;
            }
        } else {
            $replyText = $this->buildFallbackReply($lesson, $hintLevel, false);
            $usedFallback = true;
        }

        // 4. Post-LLM Output Guardrail check
        $outputCheck = $this->guardrail->inspectAiOutput($replyText);

        $aiMessage = ChatMessage::create([
            'session_id' => $session->session_id,
            'sender_type' => 'ai_mentor',
            'message_text' => $outputCheck['text'],
            'hint_level_used' => $hintLevel,
            'token_count' => $tokenCount,
        ]);

        if ($outputCheck['filtered'] && $outputCheck['violation_type'] !== null) {
            $this->guardrail->logViolation(
                $session,
                $aiMessage,
                $outputCheck['violation_type'],
                'filtered_output',
            );
        }

        return [
            'user_message' => $userMessage,
            'ai_message' => $aiMessage,
            'guardrail_triggered' => $outputCheck['filtered'],
            'violation_type' => $outputCheck['violation_type'],
            'used_fallback' => $usedFallback,
        ];
    }

    private function buildSystemInstruction(User $user, Lesson $lesson, ?int $hintLevel): string
    {
        $trackTitle = $lesson->module?->track?->title ?? 'Cybersecurity Track';
        $trackCategory = $lesson->module?->track?->category ?? 'foundations';
        $moduleTitle = $lesson->module?->title ?? 'Module';
        $objectives = $lesson->module?->learning_objectives ?? '';
        $hintsJson = json_encode($lesson->ai_hint_guidelines ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

        $hintDirective = match ($hintLevel) {
            1 => 'The learner requested HINT LEVEL 1 (Nudge): Ask 1–2 concise open-ended Socratic questions that stimulate critical thinking without naming the exact answer.',
            2 => 'The learner requested HINT LEVEL 2 (Conceptual/Tool Direction): Explain the underlying security concept or general analytical method without giving target-specific solutions or final answers.',
            3 => 'The learner requested HINT LEVEL 3 (Structured Breakdown): Provide a step-by-step analytical scaffold that the learner must still interpret and complete themselves—never state the final answer directly.',
            default => 'Respond as a Socratic cybersecurity mentor: acknowledge the learner\'s reasoning, clarify misconceptions conceptually, and guide them with probing questions.',
        };

        return <<<PROMPT
You are GuideSec AI Mentor, a Socratic, Guide-Only Intelligent Tutoring System for balanced Red Team and Blue Team cybersecurity education.

STRICT PEDAGOGICAL & ETHICAL RULES:
1. "Guide, Don't Execute": Never offer to execute commands, scan hosts, or run tools.
2. Never provide final assessment answers, ready-to-paste exploit scripts, or weaponized payloads.
3. Always maintain a balanced defensive/ethical mindset even in Red Team lessons.
4. Match the learner's language (English or Indonesian) naturally and keep responses clear, concise, and encouraging.

LEARNER PROFILE:
- Skill Level: {$user->skill_level}
- Track: {$trackTitle} ({$trackCategory})
- Module: {$moduleTitle}
- Learning Objectives: {$objectives}

CURRENT LESSON CONTEXT:
- Title: {$lesson->title}
- Lesson Type: {$lesson->lesson_type}
- Lesson Material:
{$lesson->content_markdown}

CURATED HINT GUIDELINES (Level 1-3, never leak verbatim as an answer key):
{$hintsJson}

CURRENT TURN INSTRUCTION:
{$hintDirective}
PROMPT;
    }

    /**
     * @return array<int, array{role: string, parts: array<int, array{text: string}>}>
     */
    private function buildConversationHistory(ChatSession $session): array
    {
        $recentMessages = ChatMessage::where('session_id', $session->session_id)
            ->orderByDesc('created_at')
            ->limit(12)
            ->get()
            ->reverse()
            ->values();

        return $recentMessages->map(function (ChatMessage $msg) {
            return [
                'role' => $msg->sender_type === 'user' ? 'user' : 'model',
                'parts' => [
                    ['text' => $msg->message_text],
                ],
            ];
        })->all();
    }

    private function buildFallbackReply(Lesson $lesson, ?int $hintLevel, bool $wasApiError): string
    {
        $guidelines = $lesson->ai_hint_guidelines ?? [];
        $tier = $hintLevel ?? 1;
        $key = 'level_'.$tier;
        $hintText = $guidelines[$key]
            ?? $guidelines[(string) $tier]
            ?? 'Consider which security boundary or trust assumption is being tested in this scenario, and what evidence in the lesson supports your hypothesis.';

        $prefix = $wasApiError
            ? "_(Gemini API is temporarily unreachable; using curated Socratic guidance.)_\n\n"
            : "_(Set `GEMINI_API_KEY` in `.env` to enable live Gemini Socratic responses. Showing curated Level {$tier} guidance.)_\n\n";

        $tierLabel = match ($tier) {
            1 => '**Level 1 — Socratic Nudge**',
            2 => '**Level 2 — Conceptual Direction**',
            3 => '**Level 3 — Structured Breakdown**',
            default => '**Socratic Guidance**',
        };

        return "{$prefix}{$tierLabel}\n\n{$hintText}\n\nWhat is your next hypothesis based on the lesson material?";
    }
}
