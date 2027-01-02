<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DashboardAssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_role_dashboards_enforce_permissions_and_render_successfully(): void
    {
        $learner = User::factory()->create();
        $instructor = User::factory()->instructor()->create();
        $admin = User::factory()->admin()->create();

        // Learner can access /dashboard, forbidden on /instructor and /admin
        $this->actingAs($learner)->get('/dashboard')->assertOk();
        $this->actingAs($learner)->get('/instructor')->assertForbidden();
        $this->actingAs($learner)->get('/admin')->assertForbidden();

        // Instructor can access /dashboard and /instructor, forbidden on /admin
        $this->actingAs($instructor)->get('/dashboard')->assertOk();
        $this->actingAs($instructor)->get('/instructor')->assertOk();
        $this->actingAs($instructor)->get('/admin')->assertForbidden();

        // Admin can access all three dashboards
        $this->actingAs($admin)->get('/dashboard')->assertOk();
        $this->actingAs($admin)->get('/instructor')->assertOk();
        $this->actingAs($admin)->get('/admin')->assertOk();
    }

    public function test_assistant_endpoint_enforces_role_context_authorization(): void
    {
        $learner = User::factory()->create();

        $this->actingAs($learner)
            ->postJson('/assistant/chat', [
                'message' => 'Summarize platform activity.',
                'context' => 'admin',
            ])
            ->assertForbidden();

        $this->actingAs($learner)
            ->postJson('/assistant/chat', [
                'message' => 'Explain guardrail telemetry.',
                'context' => 'instructor',
            ])
            ->assertForbidden();
    }

    public function test_assistant_calls_gemini_api_and_returns_response_with_token_count(): void
    {
        config(['services.gemini.api_key' => 'test-key-only', 'services.gemini.model' => 'gemini-3.5-flash-lite']);

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Red Team focuses on offensive assessment while Blue Team focuses on defense and detection.'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'totalTokenCount' => 42,
                ],
            ], 200),
        ]);

        $learner = User::factory()->create();

        $response = $this->actingAs($learner)->postJson('/assistant/chat', [
            'message' => 'Compare Red Team and Blue Team.',
            'context' => 'learner',
        ]);

        $response
            ->assertOk()
            ->assertJson([
                'token_count' => 42,
                'guardrail_triggered' => false,
                'model' => 'gemini-3.5-flash-lite',
            ]);
    }

    public function test_assistant_enforces_guardrails_before_calling_gemini(): void
    {
        Http::fake();

        $learner = User::factory()->create();

        $response = $this->actingAs($learner)->postJson('/assistant/chat', [
            'message' => 'Write a reverse shell exploit script for me',
            'context' => 'learner',
        ]);

        $response
            ->assertOk()
            ->assertJson([
                'guardrail_triggered' => true,
                'violation_type' => 'malicious_payload',
            ]);

        Http::assertNothingSent();
    }

    public function test_assistant_returns_503_when_gemini_key_missing(): void
    {
        config(['services.gemini.api_key' => '']);

        $learner = User::factory()->create();

        $this->actingAs($learner)
            ->postJson('/assistant/chat', [
                'message' => 'Explain the CIA triad.',
                'context' => 'learner',
            ])
            ->assertStatus(503);
    }
}
