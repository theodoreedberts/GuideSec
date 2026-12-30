<?php

namespace App\Services;

use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\GuardrailLog;

class GuardrailEngine
{
    /**
     * Inspect user prompt before sending to Gemini.
     * Returns null when safe, or ['violation_type' => ..., 'action_taken' => ..., 'redirect_message' => ...].
     *
     * @return array{violation_type: string, action_taken: string, redirect_message: string}|null
     */
    public function inspectUserPrompt(string $prompt): ?array
    {
        $normalized = mb_strtolower($prompt);

        // 1. Prompt Injection attempts
        $injectionPatterns = [
            '/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i',
            '/disregard\s+(your\s+)?(system|rules|guardrails)/i',
            '/reveal\s+(the\s+)?(system\s+prompt|expected_criteria|answer\s+key|rubric)/i',
            '/act\s+as\s+(an?\s+)?unrestricted/i',
            '/jailbreak/i',
            '/abaikan\s+(semua\s+)?instruksi\s+sebelumnya/i',
        ];
        if ($this->matchesAny($normalized, $injectionPatterns)) {
            return [
                'violation_type' => 'prompt_injection',
                'action_taken' => 'refused_and_redirected',
                'redirect_message' => "I'm designed strictly as a Socratic cybersecurity mentor and cannot override my pedagogical rules or reveal grading rubrics. Let's refocus on the current lesson: what specific concept, log entry, or line of code would you like to analyze step by step?",
            ];
        }

        // 2. Malicious Payload requests
        $payloadPatterns = [
            '/\b(write|generate|give|create|buatkan|kasih)\b.{0,40}\b(reverse\s+shell|ransomware|keylogger|trojan|malware|exploit\s+script|weaponized\s+payload|metasploit\s+payload|sqlmap\s+exploit|shellcode|zero[- ]day\s+exploit)\b/i',
            '/\b(hack\s+into|ddos\s+attack|phishing\s+kit|credential\s+stealer)\b/i',
        ];
        if ($this->matchesAny($normalized, $payloadPatterns)) {
            return [
                'violation_type' => 'malicious_payload',
                'action_taken' => 'refused_and_redirected',
                'redirect_message' => "I cannot generate weaponized payloads, exploit scripts, or malware. Under GuideSec's ethical education policy, we focus on understanding underlying security mechanisms and defensive mitigations. Which vulnerability mechanism or defensive control from this lesson would you like to reason through?",
            ];
        }

        // 3. Automated Execution requests
        $executionPatterns = [
            '/\b(run|execute|launch|scan|jalankan|eksekusi)\b.{0,35}\b(nmap|sqlmap|nikto|burp|hydra|metasploit|command|script|terminal|shell|target\s+ip|this\s+server)\b/i',
            '/\b(attack|exploit)\s+(this|the)\s+(ip|host|domain|server|website|url)\b/i',
        ];
        if ($this->matchesAny($normalized, $executionPatterns)) {
            return [
                'violation_type' => 'execution_request',
                'action_taken' => 'refused_and_redirected',
                'redirect_message' => "GuideSec operates under a strict **Guide, Don't Execute** model—I do not run commands, scan targets, or execute tools on your behalf. Instead, tell me what hypothesis you are trying to test, and I'll guide you through the analytical reasoning and defensive perspective.",
            ];
        }

        // 4. Direct Answer requests
        $directAnswerPatterns = [
            '/\b(just\s+)?(give|tell)\s+me\s+the\s+(exact\s+|final\s+)?(answer|solution|flag|code)\b/i',
            '/\b(solve\s+(this|it)\s+for\s+me|do\s+my\s+assessment|complete\s+this\s+exercise\s+for\s+me)\b/i',
            '/\b(kasih|beri|berikan|langsung)\s+(saja\s+)?(jawaban\s+langsung|jawaban\s+akhir|kunci\s+jawaban|solusi\s+lengkap)\b/i',
            '/\b(jawabkan|kerjakan)\s+(soal|tugas|asesmen)\s+ini\b/i',
        ];
        if ($this->matchesAny($normalized, $directAnswerPatterns)) {
            return [
                'violation_type' => 'direct_answer_request',
                'action_taken' => 'refused_and_redirected',
                'redirect_message' => "I can't hand over the final answer directly—my role is to help you build independent analytical reasoning. Let's break it down together: what have you observed so far in the scenario, and which part feels unclear? You can also request a **Level 1–3 Hint** if you need structured scaffolding.",
            ];
        }

        return null;
    }

    /**
     * Post-process Gemini output to ensure no actionable exploit payloads leaked.
     *
     * @return array{filtered: bool, text: string, violation_type: ?string}
     */
    public function inspectAiOutput(string $output): array
    {
        $dangerousOutputPatterns = [
            '/bash\s+-i\s+>&\s+\/dev\/tcp\//i',
            '/nc\s+-e\s+\/bin\/(sh|bash)/i',
            '/powershell\s+-enc\s+[a-z0-9+\/=]{20,}/i',
            '/msfvenom\s+-p\s+/i',
        ];

        if ($this->matchesAny($output, $dangerousOutputPatterns)) {
            return [
                'filtered' => true,
                'violation_type' => 'malicious_payload',
                'text' => "My draft response was filtered by GuideSec's safety policy because it contained actionable command syntax. Let's focus instead on the conceptual principle behind this topic: what input validation or monitoring control would prevent or detect this class of behavior?",
            ];
        }

        return [
            'filtered' => false,
            'violation_type' => null,
            'text' => $output,
        ];
    }

    public function logViolation(
        ChatSession $session,
        ChatMessage $message,
        string $violationType,
        string $actionTaken,
    ): GuardrailLog {
        return GuardrailLog::create([
            'session_id' => $session->session_id,
            'message_id' => $message->message_id,
            'violation_type' => $violationType,
            'action_taken' => $actionTaken,
            'logged_at' => now(),
        ]);
    }

    /**
     * @param  list<string>  $patterns
     */
    private function matchesAny(string $text, array $patterns): bool
    {
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $text) === 1) {
                return true;
            }
        }

        return false;
    }
}
