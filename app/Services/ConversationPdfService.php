<?php

namespace App\Services;

use App\Models\AssistantConversation;
use App\Models\AssistantMessage;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use League\CommonMark\GithubFlavoredMarkdownConverter;

class ConversationPdfService
{
    private readonly GithubFlavoredMarkdownConverter $markdown;

    public function __construct(
        private readonly GeminiClient $gemini,
    ) {
        $this->markdown = new GithubFlavoredMarkdownConverter([
            'html_input' => 'escape',
            'allow_unsafe_links' => false,
            'max_nesting_level' => 20,
        ]);
    }

    public function download(AssistantConversation $conversation): Response
    {
        $conversation->load([
            'user:user_id,full_name,email,role,skill_level',
            'project:project_id,name,description',
            'messages' => fn ($q) => $q->orderBy('created_at'),
        ]);

        $renderedMessages = $conversation->messages->map(function (AssistantMessage $msg, int $index) {
            $html = (string) $this->markdown->convert($msg->content);

            return [
                'index' => $index + 1,
                'role' => $msg->role,
                'content_raw' => $msg->content,
                'content_html' => $html,
                'token_count' => $msg->token_count,
                'guardrail_triggered' => $msg->guardrail_triggered,
                'violation_type' => $msg->violation_type,
                'created_at' => $msg->created_at?->format('Y-m-d H:i:s T') ?? '',
            ];
        })->values();

        // Build Table of Contents from user prompts when conversation has multiple turns
        $toc = $renderedMessages
            ->where('role', 'user')
            ->values()
            ->map(fn (array $item, int $idx) => [
                'number' => $idx + 1,
                'anchor' => 'msg-'.$item['index'],
                'summary' => Str::limit(trim(preg_replace('/\s+/', ' ', $item['content_raw']) ?? $item['content_raw']), 95),
            ]);

        $filename = $this->buildFilename($conversation->title);

        $pdf = Pdf::loadView('pdf.conversation', [
            'conversation' => $conversation,
            'messages' => $renderedMessages,
            'toc' => $toc,
            'exportedAt' => now()->format('Y-m-d H:i T'),
            'geminiModel' => $this->gemini->model(),
        ])->setPaper('a4', 'portrait');

        return $pdf->download($filename);
    }

    public function buildFilename(string $title): string
    {
        $clean = preg_replace('/[^A-Za-z0-9]+/', '_', trim($title)) ?? '';
        $clean = trim($clean, '_');
        if ($clean === '') {
            $clean = 'Learning_Material';
        }
        $clean = Str::limit($clean, 60, '');
        $clean = rtrim($clean, '_');

        return "GuideSec_{$clean}.pdf";
    }
}
