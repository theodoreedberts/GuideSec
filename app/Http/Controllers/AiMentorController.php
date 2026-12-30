<?php

namespace App\Http\Controllers;

use App\Models\ChatSession;
use App\Models\Lesson;
use App\Models\UserLessonProgress;
use App\Services\AiMentorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiMentorController extends Controller
{
    public function send(Request $request, Lesson $lesson, AiMentorService $mentorService): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:2000'],
            'hint_level' => ['nullable', 'integer', 'between:1,3'],
            'session_id' => ['nullable', 'uuid'],
        ]);

        $user = $request->user();

        $session = null;
        if (! empty($validated['session_id'])) {
            $session = ChatSession::where('session_id', $validated['session_id'])
                ->where('user_id', $user->user_id)
                ->where('lesson_id', $lesson->lesson_id)
                ->first();
        }

        if (! $session) {
            $session = $mentorService->getOrCreateActiveSession($user, $lesson);
        }

        $result = $mentorService->respond(
            user: $user,
            lesson: $lesson,
            session: $session,
            userText: $validated['message'],
            requestedHintLevel: isset($validated['hint_level']) ? (int) $validated['hint_level'] : null,
        );

        $progress = UserLessonProgress::where('user_id', $user->user_id)
            ->where('lesson_id', $lesson->lesson_id)
            ->first();

        return response()->json([
            'session_id' => $session->session_id,
            'user_message' => [
                'message_id' => $result['user_message']->message_id,
                'sender_type' => $result['user_message']->sender_type,
                'message_text' => $result['user_message']->message_text,
                'hint_level_used' => $result['user_message']->hint_level_used,
                'token_count' => $result['user_message']->token_count,
                'created_at' => $result['user_message']->created_at?->toISOString(),
                'guardrail_violation' => $result['guardrail_triggered'] ? $result['violation_type'] : null,
            ],
            'ai_message' => [
                'message_id' => $result['ai_message']->message_id,
                'sender_type' => $result['ai_message']->sender_type,
                'message_text' => $result['ai_message']->message_text,
                'hint_level_used' => $result['ai_message']->hint_level_used,
                'token_count' => $result['ai_message']->token_count,
                'created_at' => $result['ai_message']->created_at?->toISOString(),
                'guardrail_violation' => null,
            ],
            'guardrail_triggered' => $result['guardrail_triggered'],
            'violation_type' => $result['violation_type'],
            'used_fallback' => $result['used_fallback'],
            'highest_hint_level' => $progress?->highest_hint_level ?? 0,
        ]);
    }

    public function resetSession(Request $request, Lesson $lesson): JsonResponse
    {
        $user = $request->user();

        ChatSession::where('user_id', $user->user_id)
            ->where('lesson_id', $lesson->lesson_id)
            ->whereNull('ended_at')
            ->update(['ended_at' => now()]);

        $newSession = ChatSession::create([
            'user_id' => $user->user_id,
            'lesson_id' => $lesson->lesson_id,
            'started_at' => now(),
        ]);

        return response()->json([
            'session_id' => $newSession->session_id,
        ]);
    }
}
