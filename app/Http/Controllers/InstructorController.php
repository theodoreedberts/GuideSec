<?php

namespace App\Http\Controllers;

use App\Models\Assessment;
use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\GuardrailLog;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use App\Models\UserLessonProgress;
use App\Services\GeminiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InstructorController extends Controller
{
    public function index(GeminiClient $gemini): Response
    {
        $tracks = Track::with(['modules.lessons', 'modules.assessments'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Track $t) => [
                'track_id' => $t->track_id,
                'title' => $t->title,
                'category' => $t->category,
                'description' => $t->description,
                'is_published' => $t->is_published,
                'modules' => $t->modules->map(fn (Module $m) => [
                    'module_id' => $m->module_id,
                    'title' => $m->title,
                    'difficulty' => $m->difficulty,
                    'order_index' => $m->order_index,
                    'lessons_count' => $m->lessons->count(),
                    'assessments_count' => $m->assessments->count(),
                ]),
            ]);

        $guardrailBreakdown = GuardrailLog::select('violation_type', DB::raw('COUNT(*) as total'))
            ->groupBy('violation_type')
            ->get();

        $recentGuardrailLogs = GuardrailLog::with(['session.lesson:lesson_id,title', 'message:message_id,message_text,sender_type'])
            ->orderByDesc('logged_at')
            ->limit(20)
            ->get()
            ->map(fn (GuardrailLog $log) => [
                'log_id' => $log->log_id,
                'violation_type' => $log->violation_type,
                'action_taken' => $log->action_taken,
                'lesson_title' => $log->session?->lesson?->title ?? 'Unknown Lesson',
                'anonymized_session' => substr((string) $log->session_id, 0, 8),
                'excerpt' => mb_strimwidth((string) ($log->message?->message_text ?? ''), 0, 120, '...'),
                'logged_at' => $log->logged_at?->toISOString(),
            ]);

        $hintDistribution = UserLessonProgress::select('highest_hint_level', DB::raw('COUNT(*) as total'))
            ->groupBy('highest_hint_level')
            ->orderBy('highest_hint_level')
            ->get();

        return Inertia::render('instructor/index', [
            'tracks' => $tracks,
            'telemetry' => [
                'total_sessions' => ChatSession::count(),
                'total_messages' => ChatMessage::count(),
                'total_tokens' => (int) ChatMessage::sum('token_count'),
                'total_guardrail_events' => GuardrailLog::count(),
                'guardrail_breakdown' => $guardrailBreakdown,
                'hint_distribution' => $hintDistribution,
            ],
            'recentGuardrailLogs' => $recentGuardrailLogs,
            'geminiConfigured' => $gemini->isConfigured(),
            'geminiModel' => $gemini->model(),
        ]);
    }

    public function storeTrack(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(['red_team', 'blue_team', 'foundations'])],
            'description' => ['required', 'string'],
            'is_published' => ['boolean'],
        ]);

        Track::create([
            'title' => $validated['title'],
            'category' => $validated['category'],
            'description' => $validated['description'],
            'is_published' => (bool) ($validated['is_published'] ?? false),
        ]);

        return back()->with('status', 'Track created.');
    }

    public function togglePublish(Track $track): RedirectResponse
    {
        $track->update(['is_published' => ! $track->is_published]);

        return back()->with('status', 'Track visibility updated.');
    }

    public function storeModule(Request $request, Track $track): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'difficulty' => ['required', Rule::in(['beginner', 'intermediate', 'advanced'])],
            'learning_objectives' => ['required', 'string'],
        ]);

        $nextOrder = ((int) Module::where('track_id', $track->track_id)->max('order_index')) + 1;

        Module::create([
            'track_id' => $track->track_id,
            'title' => $validated['title'],
            'difficulty' => $validated['difficulty'],
            'order_index' => $nextOrder,
            'learning_objectives' => $validated['learning_objectives'],
        ]);

        return back()->with('status', 'Module created.');
    }

    public function storeLesson(Request $request, Module $module): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'lesson_type' => ['required', Rule::in(['concept', 'scenario_analysis', 'log_review', 'code_audit'])],
            'content_markdown' => ['required', 'string'],
            'hint_level_1' => ['required', 'string'],
            'hint_level_2' => ['required', 'string'],
            'hint_level_3' => ['required', 'string'],
        ]);

        $nextOrder = ((int) Lesson::where('module_id', $module->module_id)->max('order_index')) + 1;

        Lesson::create([
            'module_id' => $module->module_id,
            'title' => $validated['title'],
            'lesson_type' => $validated['lesson_type'],
            'content_markdown' => $validated['content_markdown'],
            'ai_hint_guidelines' => [
                'level_1' => $validated['hint_level_1'],
                'level_2' => $validated['hint_level_2'],
                'level_3' => $validated['hint_level_3'],
            ],
            'order_index' => $nextOrder,
        ]);

        return back()->with('status', 'Lesson created.');
    }

    public function storeAssessment(Request $request, Module $module): RedirectResponse
    {
        $validated = $request->validate([
            'assessment_type' => ['required', Rule::in(['multiple_choice', 'short_analysis', 'mitigation_design'])],
            'question_prompt' => ['required', 'string'],
            'expected_criteria' => ['required', 'string'],
            'max_score' => ['required', 'integer', 'min:10', 'max:1000'],
        ]);

        Assessment::create([
            'module_id' => $module->module_id,
            'assessment_type' => $validated['assessment_type'],
            'question_prompt' => $validated['question_prompt'],
            'expected_criteria' => $validated['expected_criteria'],
            'max_score' => $validated['max_score'],
        ]);

        return back()->with('status', 'Assessment created.');
    }
}
