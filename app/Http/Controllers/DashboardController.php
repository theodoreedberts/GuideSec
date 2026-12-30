<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Track;
use App\Models\UserAssessmentAttempt;
use App\Models\UserBadge;
use App\Models\UserLessonProgress;
use App\Models\UserTrackEnrollment;
use App\Services\GeminiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, GeminiClient $gemini): Response
    {
        $user = $request->user();

        $enrollments = UserTrackEnrollment::where('user_id', $user->user_id)
            ->with(['track.modules.lessons'])
            ->get();

        $progressByLesson = UserLessonProgress::where('user_id', $user->user_id)
            ->get()
            ->keyBy('lesson_id');

        $enrolledTracks = $enrollments->map(function (UserTrackEnrollment $enrollment) use ($progressByLesson) {
            $track = $enrollment->track;
            $lessonIds = $track->modules->flatMap(fn ($m) => $m->lessons->pluck('lesson_id'));
            $completed = $lessonIds->filter(fn ($id) => ($progressByLesson->get($id)?->status ?? null) === 'completed')->count();
            $total = $lessonIds->count();

            return [
                'enrollment_id' => $enrollment->enrollment_id,
                'status' => $enrollment->status,
                'enrolled_at' => $enrollment->enrolled_at?->toISOString(),
                'track_id' => $track->track_id,
                'title' => $track->title,
                'category' => $track->category,
                'description' => $track->description,
                'completed_lessons' => $completed,
                'total_lessons' => $total,
                'progress_percent' => $total > 0 ? (int) round(($completed / $total) * 100) : 0,
            ];
        })->values();

        $completedCount = $progressByLesson->where('status', 'completed')->count();
        $avgHintLevel = $progressByLesson->isNotEmpty()
            ? round((float) $progressByLesson->avg('highest_hint_level'), 2)
            : 0.0;

        $earnedBadges = UserBadge::where('user_id', $user->user_id)
            ->with('badge')
            ->orderByDesc('awarded_at')
            ->get()
            ->map(fn (UserBadge $ub) => [
                'badge_id' => $ub->badge_id,
                'name' => $ub->badge?->name,
                'description' => $ub->badge?->description,
                'criteria_code' => $ub->badge?->criteria_code,
                'awarded_at' => $ub->awarded_at?->toISOString(),
            ]);

        $recentAttempts = UserAssessmentAttempt::where('user_id', $user->user_id)
            ->with('assessment.module')
            ->orderByDesc('attempted_at')
            ->limit(5)
            ->get()
            ->map(fn (UserAssessmentAttempt $a) => [
                'attempt_id' => $a->attempt_id,
                'assessment_id' => $a->assessment_id,
                'module_title' => $a->assessment?->module?->title,
                'assessment_type' => $a->assessment?->assessment_type,
                'score' => $a->score,
                'max_score' => $a->assessment?->max_score ?? 100,
                'attempted_at' => $a->attempted_at?->toISOString(),
            ]);

        return Inertia::render('dashboard', [
            'stats' => [
                'enrolled_tracks' => $enrolledTracks->count(),
                'completed_lessons' => $completedCount,
                'total_published_lessons' => Lesson::whereHas('module.track', fn ($q) => $q->where('is_published', true))->count(),
                'avg_hint_level' => $avgHintLevel,
                'badges_count' => $earnedBadges->count(),
                'published_tracks_count' => Track::where('is_published', true)->count(),
            ],
            'enrolledTracks' => $enrolledTracks,
            'earnedBadges' => $earnedBadges,
            'recentAttempts' => $recentAttempts,
            'geminiConfigured' => $gemini->isConfigured(),
            'geminiModel' => $gemini->model(),
        ]);
    }
}
