<?php

namespace App\Http\Controllers;

use App\Models\Track;
use App\Models\UserLessonProgress;
use App\Models\UserTrackEnrollment;
use App\Services\BadgeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrackController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $category = $request->query('category');

        $query = Track::query()
            ->withCount('modules')
            ->with(['modules' => fn ($q) => $q->withCount(['lessons', 'assessments'])]);

        if (! $user->isInstructor() && ! $user->isAdmin()) {
            $query->where('is_published', true);
        }

        if (in_array($category, ['red_team', 'blue_team', 'foundations'], true)) {
            $query->where('category', $category);
        }

        $enrollments = UserTrackEnrollment::where('user_id', $user->user_id)
            ->get()
            ->keyBy('track_id');

        $tracks = $query->orderBy('created_at')->get()->map(function (Track $track) use ($enrollments) {
            $enrollment = $enrollments->get($track->track_id);

            return [
                'track_id' => $track->track_id,
                'title' => $track->title,
                'category' => $track->category,
                'description' => $track->description,
                'is_published' => $track->is_published,
                'modules_count' => $track->modules_count,
                'lessons_count' => $track->modules->sum('lessons_count'),
                'assessments_count' => $track->modules->sum('assessments_count'),
                'enrollment_status' => $enrollment?->status,
            ];
        });

        return Inertia::render('tracks/index', [
            'tracks' => $tracks,
            'activeCategory' => $category ?? 'all',
        ]);
    }

    public function show(Request $request, Track $track): Response
    {
        $user = $request->user();

        if (! $track->is_published && ! $user->isInstructor() && ! $user->isAdmin()) {
            abort(404);
        }

        $track->load([
            'modules.lessons',
            'modules.assessments',
        ]);

        $enrollment = UserTrackEnrollment::where('user_id', $user->user_id)
            ->where('track_id', $track->track_id)
            ->first();

        $lessonIds = $track->modules->flatMap(fn ($m) => $m->lessons->pluck('lesson_id'));
        $progressMap = UserLessonProgress::where('user_id', $user->user_id)
            ->whereIn('lesson_id', $lessonIds)
            ->get()
            ->keyBy('lesson_id');

        return Inertia::render('tracks/show', [
            'track' => [
                'track_id' => $track->track_id,
                'title' => $track->title,
                'category' => $track->category,
                'description' => $track->description,
                'is_published' => $track->is_published,
                'enrollment_status' => $enrollment?->status,
                'modules' => $track->modules->map(fn ($module) => [
                    'module_id' => $module->module_id,
                    'title' => $module->title,
                    'difficulty' => $module->difficulty,
                    'order_index' => $module->order_index,
                    'learning_objectives' => $module->learning_objectives,
                    'lessons' => $module->lessons->map(function ($lesson) use ($progressMap) {
                        $prog = $progressMap->get($lesson->lesson_id);

                        return [
                            'lesson_id' => $lesson->lesson_id,
                            'title' => $lesson->title,
                            'lesson_type' => $lesson->lesson_type,
                            'order_index' => $lesson->order_index,
                            'status' => $prog?->status ?? 'not_started',
                            'highest_hint_level' => $prog?->highest_hint_level ?? 0,
                        ];
                    }),
                    'assessments' => $module->assessments->map(fn ($a) => [
                        'assessment_id' => $a->assessment_id,
                        'assessment_type' => $a->assessment_type,
                        'question_prompt' => $a->question_prompt,
                        'max_score' => $a->max_score,
                    ]),
                ]),
            ],
        ]);
    }

    public function enroll(Request $request, Track $track, BadgeService $badgeService): RedirectResponse
    {
        $user = $request->user();

        UserTrackEnrollment::updateOrCreate(
            [
                'user_id' => $user->user_id,
                'track_id' => $track->track_id,
            ],
            [
                'status' => 'active',
                'enrolled_at' => now(),
            ]
        );

        $badgeService->evaluateForUser($user);

        return back()->with('status', 'Enrolled in '.$track->title);
    }
}
