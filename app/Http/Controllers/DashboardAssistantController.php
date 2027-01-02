<?php

namespace App\Http\Controllers;

use App\Services\DashboardAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use RuntimeException;

class DashboardAssistantController extends Controller
{
    public function send(Request $request, DashboardAssistantService $assistant): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:2000'],
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $user = $request->user();
        $context = $validated['context'];

        if ($context === 'admin' && ! $user->isAdmin()) {
            abort(403, 'Unauthorized assistant context.');
        }

        if ($context === 'instructor' && ! $user->isInstructor() && ! $user->isAdmin()) {
            abort(403, 'Unauthorized assistant context.');
        }

        $sessionKey = "dashboard_assistant_history_{$context}";
        /** @var array<int, array{role: string, text: string}> $history */
        $history = $request->session()->get($sessionKey, []);

        try {
            $result = $assistant->respond($user, $context, $validated['message'], $history);
        } catch (RuntimeException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 503);
        }

        $history[] = ['role' => 'user', 'text' => $validated['message']];
        $history[] = ['role' => 'assistant', 'text' => $result['reply']];
        $request->session()->put($sessionKey, array_slice($history, -16));

        return response()->json([
            'reply' => $result['reply'],
            'token_count' => $result['token_count'],
            'guardrail_triggered' => $result['guardrail_triggered'],
            'violation_type' => $result['violation_type'],
            'model' => $result['model'],
            'timestamp' => now()->toISOString(),
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'context' => ['required', 'string', Rule::in(['learner', 'instructor', 'admin'])],
        ]);

        $request->session()->forget("dashboard_assistant_history_{$validated['context']}");

        return response()->json(['status' => 'cleared']);
    }
}
