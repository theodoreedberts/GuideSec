<?php

namespace App\Http\Controllers;

use App\Models\Assessment;
use App\Models\UserAssessmentAttempt;
use App\Services\AssessmentEvaluatorService;
use App\Services\BadgeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssessmentController extends Controller
{
    public function show(Request $request, Assessment $assessment): Response
    {
        $user = $request->user();
        $assessment->load('module.track');

        $attempts = UserAssessmentAttempt::where('user_id', $user->user_id)
            ->where('assessment_id', $assessment->assessment_id)
            ->orderByDesc('attempted_at')
            ->get()
            ->map(fn (UserAssessmentAttempt $a) => [
                'attempt_id' => $a->attempt_id,
                'submitted_answer' => $a->submitted_answer,
                'score' => $a->score,
                'ai_feedback' => $a->ai_feedback,
                'attempted_at' => $a->attempted_at?->toISOString(),
            ]);

        return Inertia::render('assessments/show', [
            'assessment' => [
                'assessment_id' => $assessment->assessment_id,
                'question_prompt' => $assessment->question_prompt,
                'assessment_type' => $assessment->assessment_type,
                'max_score' => $assessment->max_score,
                'module_title' => $assessment->module->title,
                'track_id' => $assessment->module->track->track_id,
                'track_title' => $assessment->module->track->title,
                'track_category' => $assessment->module->track->category,
            ],
            'attempts' => $attempts,
        ]);
    }

    public function submit(
        Request $request,
        Assessment $assessment,
        AssessmentEvaluatorService $evaluator,
        BadgeService $badgeService,
    ): RedirectResponse {
        $validated = $request->validate([
            'submitted_answer' => ['required', 'string', 'min:10', 'max:5000'],
        ]);

        $user = $request->user();
        $evaluation = $evaluator->evaluate($assessment, $validated['submitted_answer']);

        UserAssessmentAttempt::create([
            'user_id' => $user->user_id,
            'assessment_id' => $assessment->assessment_id,
            'submitted_answer' => $validated['submitted_answer'],
            'score' => $evaluation['score'],
            'ai_feedback' => $evaluation['ai_feedback'],
            'attempted_at' => now(),
        ]);

        $badgeService->evaluateForUser($user);

        return back()->with('status', 'Assessment evaluated!');
    }
}
