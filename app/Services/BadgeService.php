<?php

namespace App\Services;

use App\Models\Badge;
use App\Models\User;
use App\Models\UserAssessmentAttempt;
use App\Models\UserBadge;
use App\Models\UserLessonProgress;
use App\Models\UserTrackEnrollment;

class BadgeService
{
    /**
     * Evaluate all badge criteria for a user and award any newly earned badges.
     *
     * @return list<Badge>
     */
    public function evaluateForUser(User $user): array
    {
        $badges = Badge::all()->keyBy('criteria_code');
        $alreadyEarned = UserBadge::where('user_id', $user->user_id)->pluck('badge_id')->all();
        $newlyAwarded = [];

        $completedLessons = UserLessonProgress::where('user_id', $user->user_id)
            ->where('status', 'completed')
            ->get();

        // 1. first_lesson_completed
        if ($completedLessons->count() >= 1) {
            $this->awardIfEligible($user, $badges->get('first_lesson_completed'), $alreadyEarned, $newlyAwarded);
        }

        // 2. independent_thinker (completed >= 1 lesson with highest_hint_level <= 1)
        if ($completedLessons->where('highest_hint_level', '<=', 1)->count() >= 1) {
            $this->awardIfEligible($user, $badges->get('independent_thinker'), $alreadyEarned, $newlyAwarded);
        }

        // 3. dual_team_explorer (enrolled in both red_team and blue_team tracks)
        $categories = UserTrackEnrollment::where('user_id', $user->user_id)
            ->with('track:track_id,category')
            ->get()
            ->pluck('track.category')
            ->filter()
            ->unique();

        if ($categories->contains('red_team') && $categories->contains('blue_team')) {
            $this->awardIfEligible($user, $badges->get('dual_team_explorer'), $alreadyEarned, $newlyAwarded);
        }

        // 4. assessment_ace (scored >= 80% on any assessment)
        $hasHighScore = UserAssessmentAttempt::where('user_id', $user->user_id)
            ->with('assessment:assessment_id,max_score')
            ->get()
            ->contains(fn (UserAssessmentAttempt $attempt) => $attempt->assessment && $attempt->score >= (0.8 * $attempt->assessment->max_score));

        if ($hasHighScore) {
            $this->awardIfEligible($user, $badges->get('assessment_ace'), $alreadyEarned, $newlyAwarded);
        }

        return $newlyAwarded;
    }

    /**
     * @param  list<string>  $alreadyEarned
     * @param  list<Badge>  $newlyAwarded
     */
    private function awardIfEligible(User $user, ?Badge $badge, array &$alreadyEarned, array &$newlyAwarded): void
    {
        if (! $badge || in_array($badge->badge_id, $alreadyEarned, true)) {
            return;
        }

        UserBadge::firstOrCreate(
            [
                'user_id' => $user->user_id,
                'badge_id' => $badge->badge_id,
            ],
            [
                'awarded_at' => now(),
            ]
        );

        $alreadyEarned[] = $badge->badge_id;
        $newlyAwarded[] = $badge;
    }
}
