<?php

namespace App\Http\Controllers;

use App\Models\Badge;
use App\Models\UserBadge;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BadgeController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $earned = UserBadge::where('user_id', $user->user_id)
            ->get()
            ->keyBy('badge_id');

        $badges = Badge::orderBy('name')->get()->map(function (Badge $badge) use ($earned) {
            $award = $earned->get($badge->badge_id);

            return [
                'badge_id' => $badge->badge_id,
                'name' => $badge->name,
                'description' => $badge->description,
                'criteria_code' => $badge->criteria_code,
                'earned' => $award !== null,
                'awarded_at' => $award?->awarded_at?->toISOString(),
            ];
        });

        return Inertia::render('badges/index', [
            'badges' => $badges,
        ]);
    }
}
