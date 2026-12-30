<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\UserLessonProgress;
use App\Models\UserTrackEnrollment;
use App\Services\AiMentorService;
use App\Services\BadgeService;
use App\Services\GeminiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LessonController extends Controller
{
    public function show(
        Request $request,
        Lesson $lesson,
        AiMentorService $mentorService,
        GeminiClient $gemini,
    ): Response {
        $user = $request->user();
        $lesson->load(['module.track', 'module.lessons', 'module.assessments']);

        // Ensure enrollment & progress exist when entering a lesson
        if ($lesson->module?->track) {
            UserTrackEnrollment::firstOrCreate(
                [
                    'user_id' => $user->user_id,
                    'track_id' => $lesson->module->track->track_id,
                ],
                [
                    'status' => 'active',
                    'enrolled_at' => now(),
                ]
            );
        }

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
            $progress->update(['status' => 'in_progress']);
        }

        $session = $mentorService->getOrCreateActiveSession($user, $lesson);
        $messages = $session->messages()
            ->with('guardrailLogs')
            ->get()
            ->map(fn ($msg) => [
                'message_id' => $msg->message_id,
                'sender_type' => $msg->sender_type,
                'message_text' => $msg->message_text,
                'hint_level_used' => $msg->hint_level_used,
                'token_count' => $msg->token_count,
                'created_at' => $msg->created_at?->toISOString(),
                'guardrail_violation' => $msg->guardrailLogs->first()?->violation_type,
            ]);

        return Inertia::render('lessons/show', [
            'lesson' => [
                'lesson_id' => $lesson->lesson_id,
                'title' => $lesson->title,
                'content_markdown' => $lesson->content_markdown,
                'lesson_type' => $lesson->lesson_type,
                'order_index' => $lesson->order_index,
                'module' => [
                    'module_id' => $lesson->module->module_id,
                    'title' => $lesson->module->title,
                    'difficulty' => $lesson->module->difficulty,
                    'learning_objectives' => $lesson->module->learning_objectives,
                    'track_id' => $lesson->module->track->track_id,
                    'track_title' => $lesson->module->track->title,
                    'track_category' => $lesson->module->track->category,
                    'assessments' => $lesson->module->assessments->map(fn ($a) => [
                        'assessment_id' => $a->assessment_id,
                        'assessment_type' => $a->assessment_type,
                    ]),
                ],
            ],
            'progress' => [
                'status' => $progress->status,
                'highest_hint_level' => $progress->highest_hint_level,
                'completed_at' => $progress->completed_at?->toISOString(),
            ],
            'sessionId' => $session->session_id,
            'initialMessages' => $messages,
            'geminiConfigured' => $gemini->isConfigured(),
            'geminiModel' => $gemini->model(),
        ]);
    }

    public function complete(Request $request, Lesson $lesson, BadgeService $badgeService): RedirectResponse
    {
        $user = $request->user();

        $progress = UserLessonProgress::firstOrCreate(
            [
                'user_id' => $user->user_id,
                'lesson_id' => $lesson->lesson_id,
            ],
            [
                'status' => 'completed',
                'highest_hint_level' => 0,
                'completed_at' => now(),
            ]
        );

        $progress->update([
            'status' => 'completed',
            'completed_at' => $progress->completed_at ?? now(),
        ]);

        $badgeService->evaluateForUser($user);

        return back()->with('status', 'Lesson marked as completed!');
    }
}
