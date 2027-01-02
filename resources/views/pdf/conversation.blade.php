<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>GuideSec — {{ $conversation->title }}</title>
    <style>
        @page {
            margin: 72px 48px 64px 48px;
        }
        body {
            font-family: DejaVu Sans, Helvetica, Arial, sans-serif;
            font-size: 10.5pt;
            line-height: 1.55;
            color: #1B1717;
            background-color: #FFFFFF;
            margin: 0;
            padding: 0;
        }
        .running-header {
            position: fixed;
            top: -50px;
            left: 0;
            right: 0;
            height: 34px;
            border-bottom: 1.5px solid #810100;
            font-size: 8.5pt;
            color: #1B1717;
        }
        .running-header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .brand-mark {
            font-weight: bold;
            color: #810100;
            letter-spacing: 0.04em;
            text-transform: uppercase;
        }
        .running-footer {
            position: fixed;
            bottom: -44px;
            left: 0;
            right: 0;
            height: 28px;
            border-top: 1px solid #D4D0C2;
            font-size: 8pt;
            color: #5C5552;
            padding-top: 6px;
        }
        .cover-banner {
            background-color: #EDEBDD;
            border-left: 5px solid #810100;
            border-top: 1px solid #D4D0C2;
            border-right: 1px solid #D4D0C2;
            border-bottom: 1px solid #D4D0C2;
            padding: 18px 20px;
            margin-bottom: 20px;
        }
        .cover-eyebrow {
            font-size: 8pt;
            font-weight: bold;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #810100;
            margin-bottom: 6px;
        }
        .cover-title {
            font-size: 17pt;
            font-weight: bold;
            color: #1B1717;
            margin: 0 0 10px 0;
            line-height: 1.25;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8.5pt;
            margin-top: 8px;
        }
        .meta-table td {
            padding: 3px 8px 3px 0;
            vertical-align: top;
        }
        .meta-label {
            font-weight: bold;
            color: #5C5552;
            width: 115px;
        }
        .toc-box {
            background-color: #F2F0E4;
            border: 1px solid #D4D0C2;
            padding: 14px 18px;
            margin-bottom: 22px;
            page-break-inside: avoid;
        }
        .toc-title {
            font-size: 10pt;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #810100;
            margin: 0 0 8px 0;
        }
        .toc-list {
            margin: 0;
            padding-left: 18px;
            font-size: 9pt;
        }
        .toc-list li {
            margin-bottom: 4px;
        }
        .section-heading {
            font-size: 11pt;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #810100;
            border-bottom: 1px solid #D4D0C2;
            padding-bottom: 4px;
            margin: 18px 0 14px 0;
        }
        .message-card {
            border: 1px solid #D4D0C2;
            margin-bottom: 14px;
            background-color: #FFFFFF;
        }
        .message-card.role-user {
            background-color: #F2F0E4;
            border-left: 4px solid #1B1717;
        }
        .message-card.role-assistant {
            background-color: #FFFFFF;
            border-left: 4px solid #810100;
        }
        .message-header {
            padding: 7px 12px;
            border-bottom: 1px solid #E2DEC9;
            font-size: 8.5pt;
            background-color: #EDEBDD;
        }
        .message-header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .role-label {
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .role-label.assistant {
            color: #810100;
        }
        .timestamp {
            text-align: right;
            color: #5C5552;
            font-size: 8pt;
        }
        .guardrail-tag {
            display: inline-block;
            background-color: #810100;
            color: #EDEBDD;
            font-size: 7.5pt;
            font-weight: bold;
            padding: 1px 6px;
            margin-left: 8px;
            text-transform: uppercase;
        }
        .message-body {
            padding: 10px 14px;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        .message-body p {
            margin: 0 0 8px 0;
        }
        .message-body p:last-child {
            margin-bottom: 0;
        }
        .message-body h1, .message-body h2, .message-body h3, .message-body h4 {
            color: #1B1717;
            margin: 10px 0 6px 0;
            line-height: 1.3;
        }
        .message-body h1 { font-size: 13pt; }
        .message-body h2 { font-size: 11.5pt; }
        .message-body h3 { font-size: 10.5pt; }
        .message-body ul, .message-body ol {
            margin: 6px 0 8px 0;
            padding-left: 20px;
        }
        .message-body li {
            margin-bottom: 3px;
        }
        .message-body pre {
            background-color: #F2F0E4;
            border: 1px solid #D4D0C2;
            padding: 8px 10px;
            font-family: DejaVu Sans Mono, Courier, monospace;
            font-size: 8.5pt;
            line-height: 1.45;
            white-space: pre-wrap;
            word-break: break-word;
            margin: 8px 0;
        }
        .message-body code {
            font-family: DejaVu Sans Mono, Courier, monospace;
            font-size: 8.5pt;
            background-color: #F2F0E4;
            padding: 1px 4px;
        }
        .message-body pre code {
            background-color: transparent;
            padding: 0;
        }
        .message-body table {
            width: 100%;
            border-collapse: collapse;
            margin: 8px 0;
            font-size: 8.5pt;
        }
        .message-body th, .message-body td {
            border: 1px solid #C8C3B2;
            padding: 5px 7px;
            text-align: left;
            vertical-align: top;
        }
        .message-body th {
            background-color: #EDEBDD;
            font-weight: bold;
        }
        .message-body blockquote {
            border-left: 3px solid #810100;
            margin: 8px 0;
            padding: 4px 10px;
            background-color: #F2F0E4;
            color: #3A3434;
        }
        .empty-state {
            background-color: #F2F0E4;
            border: 1px dashed #810100;
            padding: 18px;
            text-align: center;
            font-size: 9.5pt;
            color: #5C5552;
        }
    </style>
</head>
<body>
    <div class="running-header">
        <table class="running-header-table">
            <tr>
                <td class="brand-mark">GuideSec · Offline Learning Material</td>
                <td style="text-align: right; color: #5C5552;">{{ \Illuminate\Support\Str::limit($conversation->title, 55) }}</td>
            </tr>
        </table>
    </div>

    <div class="running-footer">
        <table class="running-header-table">
            <tr>
                <td>GuideSec Socratic Cybersecurity ITS · Guide, Don't Execute</td>
                <td style="text-align: right;">Exported {{ $exportedAt }}</td>
            </tr>
        </table>
    </div>

    <div class="cover-banner">
        <div class="cover-eyebrow">GuideSec AI Workspace — Offline Study Export</div>
        <h1 class="cover-title">{{ $conversation->title }}</h1>
        <table class="meta-table">
            <tr>
                <td class="meta-label">Learner / User:</td>
                <td>{{ $conversation->user?->full_name ?? 'Authenticated User' }} ({{ ucfirst($conversation->context) }} Workspace)</td>
                <td class="meta-label">Export Date:</td>
                <td>{{ $exportedAt }}</td>
            </tr>
            <tr>
                <td class="meta-label">Project:</td>
                <td>{{ $conversation->project?->name ?? 'Standalone Conversation' }}</td>
                <td class="meta-label">AI Model:</td>
                <td>{{ $geminiModel }}</td>
            </tr>
            @if ($conversation->project?->description)
                <tr>
                    <td class="meta-label">Project Notes:</td>
                    <td colspan="3">{{ $conversation->project->description }}</td>
                </tr>
            @endif
        </table>
    </div>

    @if ($toc->count() >= 2)
        <div class="toc-box">
            <div class="toc-title">Table of Contents</div>
            <ol class="toc-list">
                @foreach ($toc as $entry)
                    <li>{{ $entry['summary'] }}</li>
                @endforeach
            </ol>
        </div>
    @endif

    <div class="section-heading">Conversation Transcript ({{ $messages->count() }} {{ $messages->count() === 1 ? 'Message' : 'Messages' }})</div>

    @if ($messages->isEmpty())
        <div class="empty-state">
            No messages have been recorded in this conversation yet. Send a question in GuideSec AI Workspace and export again to generate full study notes.
        </div>
    @else
        @foreach ($messages as $msg)
            <div id="msg-{{ $msg['index'] }}" class="message-card {{ $msg['role'] === 'user' ? 'role-user' : 'role-assistant' }}">
                <div class="message-header">
                    <table class="message-header-table">
                        <tr>
                            <td>
                                <span class="role-label {{ $msg['role'] === 'assistant' ? 'assistant' : '' }}">
                                    {{ $msg['role'] === 'user' ? 'User Question' : 'GuideSec AI Mentor' }}
                                </span>
                                @if ($msg['guardrail_triggered'])
                                    <span class="guardrail-tag">Guardrail: {{ str_replace('_', ' ', (string) $msg['violation_type']) }}</span>
                                @endif
                            </td>
                            <td class="timestamp">{{ $msg['created_at'] }}</td>
                        </tr>
                    </table>
                </div>
                <div class="message-body">
                    {!! $msg['content_html'] !!}
                </div>
            </div>
        @endforeach
    @endif

    <script type="text/php">
        if (isset($pdf)) {
            $text = "Page {PAGE_NUM} of {PAGE_COUNT}";
            $size = 8;
            $font = $fontMetrics->getFont("DejaVu Sans", "normal");
            $width = $fontMetrics->getTextWidth($text, $font, $size);
            $x = ($pdf->get_width() - $width) / 2;
            $y = $pdf->get_height() - 34;
            $pdf->page_text($x, $y, $text, $font, $size, [0.36, 0.33, 0.32]);
        }
    </script>
</body>
</html>
