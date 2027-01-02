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

    public function test_pinned_chats_persist_without_duplicates_and_can_be_unpinned(): void
    {
        $learner = User::factory()->create();

        $created = $this->actingAs($learner)
            ->postJson('/assistant/conversations', [
                'context' => 'learner',
                'title' => 'SQL Injection Deep Dive',
            ])
            ->assertCreated();

        $convId = $created->json('conversation.conversation_id');

        // Pin conversation
        $pinnedResponse = $this->actingAs($learner)
            ->patchJson("/assistant/conversations/{$convId}/pin")
            ->assertOk()
            ->assertJsonPath('conversation.is_pinned', true);

        $this->assertCount(1, $pinnedResponse->json('workspace.pinned'));
        $this->assertCount(0, $pinnedResponse->json('workspace.recent'));

        // Reload workspace: still pinned with zero duplicates
        $workspace = $this->actingAs($learner)
            ->getJson('/assistant/workspace?context=learner')
            ->assertOk();

        $this->assertCount(1, $workspace->json('pinned'));
        $this->assertCount(0, $workspace->json('recent'));

        // Unpin conversation -> moves back to recent
        $unpinned = $this->actingAs($learner)
            ->patchJson("/assistant/conversations/{$convId}/pin")
            ->assertOk()
            ->assertJsonPath('conversation.is_pinned', false);

        $this->assertCount(0, $unpinned->json('workspace.pinned'));
        $this->assertCount(1, $unpinned->json('workspace.recent'));
    }

    public function test_projects_crud_and_conversation_assignment_preserve_conversations_on_delete(): void
    {
        $learner = User::factory()->create();

        // Create project
        $projectRes = $this->actingAs($learner)
            ->postJson('/assistant/projects', [
                'name' => 'Red Team Lab Prep',
                'description' => 'OWASP Top 10 study notes',
                'context' => 'learner',
            ])
            ->assertCreated();

        $projectId = $projectRes->json('project.project_id');

        // Rename project
        $this->actingAs($learner)
            ->patchJson("/assistant/projects/{$projectId}", [
                'name' => 'Red Team Study Group',
                'description' => 'Updated notes',
                'context' => 'learner',
            ])
            ->assertOk()
            ->assertJsonPath('project.name', 'Red Team Study Group');

        // Create conversation and move into project
        $convRes = $this->actingAs($learner)
            ->postJson('/assistant/conversations', [
                'context' => 'learner',
                'title' => 'Reconnaissance Notes',
            ])
            ->assertCreated();

        $convId = $convRes->json('conversation.conversation_id');

        $moved = $this->actingAs($learner)
            ->patchJson("/assistant/conversations/{$convId}/move", [
                'project_id' => $projectId,
            ])
            ->assertOk()
            ->assertJsonPath('conversation.project_id', $projectId);

        $this->assertCount(1, $moved->json('workspace.projects.0.conversations'));
        $this->assertCount(0, $moved->json('workspace.recent'));

        // Delete project -> conversation is NOT deleted and returns to recent
        $deleted = $this->actingAs($learner)
            ->deleteJson("/assistant/projects/{$projectId}?context=learner")
            ->assertOk();

        $this->assertCount(0, $deleted->json('workspace.projects'));
        $this->assertCount(1, $deleted->json('workspace.recent'));
        $this->assertSame($convId, $deleted->json('workspace.recent.0.conversation_id'));
    }

    public function test_users_cannot_access_or_modify_another_users_projects_or_conversations(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $projectId = $this->actingAs($owner)
            ->postJson('/assistant/projects', ['name' => 'Private Project', 'context' => 'learner'])
            ->json('project.project_id');

        $convId = $this->actingAs($owner)
            ->postJson('/assistant/conversations', ['context' => 'learner', 'title' => 'Private Chat'])
            ->json('conversation.conversation_id');

        $this->actingAs($other)->getJson("/assistant/conversations/{$convId}")->assertForbidden();
        $this->actingAs($other)->patchJson("/assistant/conversations/{$convId}/pin")->assertForbidden();
        $this->actingAs($other)->patchJson("/assistant/conversations/{$convId}/move", ['project_id' => $projectId])->assertForbidden();
        $this->actingAs($other)->deleteJson("/assistant/conversations/{$convId}")->assertForbidden();

        $this->actingAs($other)->patchJson("/assistant/projects/{$projectId}", ['name' => 'Hacked'])->assertForbidden();
        $this->actingAs($other)->deleteJson("/assistant/projects/{$projectId}")->assertForbidden();
        $this->actingAs($other)->get("/assistant/conversations/{$convId}/export-pdf")->assertForbidden();
    }

    public function test_global_new_conversation_always_sets_project_id_null_and_project_chat_persists_project_id(): void
    {
        config(['services.gemini.api_key' => 'test-key', 'services.gemini.model' => 'gemini-3.5-flash-lite']);

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    ['content' => ['parts' => [['text' => 'Socratic response for routing test.']]]],
                ],
                'usageMetadata' => ['totalTokenCount' => 25],
            ], 200),
        ]);

        $learner = User::factory()->create();

        $projectId = $this->actingAs($learner)
            ->postJson('/assistant/projects', ['name' => 'Blue Team Logs', 'context' => 'learner'])
            ->assertCreated()
            ->json('project.project_id');

        // 1. Explicit New Chat in Project -> belongs to project
        $projectChat = $this->actingAs($learner)
            ->postJson('/assistant/chat', [
                'message' => 'How do I spot brute force in Nginx logs?',
                'context' => 'learner',
                'project_id' => $projectId,
            ])
            ->assertOk();

        $this->assertSame($projectId, $projectChat->json('conversation.project_id'));

        // 2. Global New Conversation (project_id = null) -> standalone in Recent Chats
        $standaloneChat = $this->actingAs($learner)
            ->postJson('/assistant/chat', [
                'message' => 'What is the CIA triad?',
                'context' => 'learner',
                'project_id' => null,
            ])
            ->assertOk();

        $this->assertNull($standaloneChat->json('conversation.project_id'));

        // Verify workspace reload preserves both correctly
        $workspace = $this->actingAs($learner)
            ->getJson('/assistant/workspace?context=learner')
            ->assertOk();

        $this->assertCount(1, $workspace->json('projects.0.conversations'));
        $this->assertCount(1, $workspace->json('recent'));
    }

    public function test_pdf_export_supports_markdown_code_tables_empty_chat_and_all_roles(): void
    {
        config(['services.gemini.api_key' => 'test-key', 'services.gemini.model' => 'gemini-3.5-flash-lite']);

        $markdownReply = "## SQL Injection Defense\n\nUse parameterized queries:\n\n```php\n\$stmt = \$pdo->prepare('SELECT * FROM users WHERE email = ?');\n```\n\n| Control | Layer |\n|---|---|\n| Prepared Statements | Database |\n| Input Validation | Application |\n\n- Never concatenate input\n- Hash passwords with bcrypt";

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    ['content' => ['parts' => [['text' => $markdownReply]]]],
                ],
                'usageMetadata' => ['totalTokenCount' => 88],
            ], 200),
        ]);

        foreach (['learner', 'instructor', 'admin'] as $role) {
            $user = match ($role) {
                'instructor' => User::factory()->instructor()->create(),
                'admin' => User::factory()->admin()->create(),
                default => User::factory()->create(),
            };

            // 1. Export empty conversation gracefully
            $emptyConvId = $this->actingAs($user)
                ->postJson('/assistant/conversations', [
                    'context' => $role,
                    'title' => 'Empty Study Notes',
                ])
                ->assertCreated()
                ->json('conversation.conversation_id');

            $emptyPdf = $this->actingAs($user)->get("/assistant/conversations/{$emptyConvId}/export-pdf");
            $emptyPdf->assertOk();
            $this->assertStringContainsString('application/pdf', (string) $emptyPdf->headers->get('content-type'));
            $this->assertStringStartsWith('%PDF-', $emptyPdf->getContent());

            // 2. Export populated project conversation with Markdown & code blocks
            $projectId = $this->actingAs($user)
                ->postJson('/assistant/projects', ['name' => 'Network Security', 'context' => $role])
                ->assertCreated()
                ->json('project.project_id');

            $chat = $this->actingAs($user)
                ->postJson('/assistant/chat', [
                    'message' => 'Explain SQL injection <script>alert(1)</script> defense.',
                    'context' => $role,
                    'project_id' => $projectId,
                ])
                ->assertOk();

            $convId = $chat->json('conversation_id');
            $pdfResponse = $this->actingAs($user)->get("/assistant/conversations/{$convId}/export-pdf");

            $pdfResponse->assertOk();
            $this->assertStringContainsString('application/pdf', (string) $pdfResponse->headers->get('content-type'));
            $this->assertStringContainsString('GuideSec_', (string) $pdfResponse->headers->get('content-disposition'));
            $this->assertStringStartsWith('%PDF-', $pdfResponse->getContent());
        }
    }
}
