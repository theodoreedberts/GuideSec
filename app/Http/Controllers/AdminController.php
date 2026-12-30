<?php

namespace App\Http\Controllers;

use App\Models\ChatMessage;
use App\Models\GuardrailLog;
use App\Models\Track;
use App\Models\User;
use App\Services\GeminiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    public function index(GeminiClient $gemini): Response
    {
        $users = User::orderByDesc('created_at')
            ->get()
            ->map(fn (User $u) => [
                'user_id' => $u->user_id,
                'full_name' => $u->full_name,
                'email' => $u->email,
                'role' => $u->role,
                'skill_level' => $u->skill_level,
                'created_at' => $u->created_at?->toISOString(),
            ]);

        return Inertia::render('admin/index', [
            'users' => $users,
            'system' => [
                'gemini_configured' => $gemini->isConfigured(),
                'gemini_model' => $gemini->model(),
                'total_users' => $users->count(),
                'total_tracks' => Track::count(),
                'total_tokens' => (int) ChatMessage::sum('token_count'),
                'total_guardrail_logs' => GuardrailLog::count(),
            ],
        ]);
    }

    public function updateUser(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'role' => ['required', Rule::in(['learner', 'instructor', 'admin'])],
            'skill_level' => ['required', Rule::in(['beginner', 'intermediate', 'advanced'])],
        ]);

        $user->update($validated);

        return back()->with('status', 'User updated.');
    }
}
