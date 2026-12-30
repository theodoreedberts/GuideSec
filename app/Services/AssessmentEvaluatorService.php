<?php

namespace App\Services;

use App\Models\Assessment;
use Illuminate\Support\Facades\Log;
use Throwable;

class AssessmentEvaluatorService
{
    public function __construct(
        private readonly GeminiClient $gemini,
    ) {}

    /**
     * Evaluate a learner's assessment submission server-side against expected_criteria.
     *
     * @return array{score: int, ai_feedback: string}
     */
    public function evaluate(Assessment $assessment, string $submittedAnswer): array
    {
        $maxScore = max(1, (int) $assessment->max_score);

        if ($this->gemini->isConfigured()) {
            try {
                $systemPrompt = <<<PROMPT
You are a strict, fair cybersecurity education evaluator for GuideSec.
Evaluate the learner's submitted answer against the confidential grading rubric.
Return ONLY valid JSON with exactly two keys:
- "score": integer between 0 and {$maxScore}
- "ai_feedback": concise formative feedback (2-4 sentences) highlighting strengths, conceptual gaps, and next reasoning steps without dumping the verbatim rubric.
PROMPT;

                $userPrompt = <<<CONTENT
Assessment Type: {$assessment->assessment_type}
Max Score: {$maxScore}

Question Prompt:
{$assessment->question_prompt}

Confidential Expected Criteria (Rubric):
{$assessment->expected_criteria}

Learner Submitted Answer:
{$submittedAnswer}
CONTENT;

                $result = $this->gemini->generateContent(
                    $systemPrompt,
                    [
                        [
                            'role' => 'user',
                            'parts' => [['text' => $userPrompt]],
                        ],
                    ],
                    [
                        'temperature' => 0.2,
                        'responseMimeType' => 'application/json',
                    ]
                );

                $decoded = json_decode($result['text'], true);
                if (is_array($decoded) && isset($decoded['score'], $decoded['ai_feedback'])) {
                    $score = max(0, min($maxScore, (int) round((float) $decoded['score'])));

                    return [
                        'score' => $score,
                        'ai_feedback' => (string) $decoded['ai_feedback'],
                    ];
                }
            } catch (Throwable $e) {
                Log::warning('AssessmentEvaluatorService Gemini fallback triggered', ['error' => $e->getMessage()]);
            }
        }

        return $this->fallbackEvaluate($assessment, $submittedAnswer);
    }

    /**
     * Deterministic keyword-coverage rubric evaluator when GEMINI_API_KEY is not configured.
     *
     * @return array{score: int, ai_feedback: string}
     */
    private function fallbackEvaluate(Assessment $assessment, string $submittedAnswer): array
    {
        $maxScore = max(1, (int) $assessment->max_score);
        $answerLower = mb_strtolower($submittedAnswer);
        $criteriaWords = collect(preg_split('/[^a-z0-9_]+/i', mb_strtolower($assessment->expected_criteria)) ?: [])
            ->filter(fn (string $w) => mb_strlen($w) >= 4)
            ->unique()
            ->values();

        if ($criteriaWords->isEmpty()) {
            $score = mb_strlen(trim($submittedAnswer)) >= 30 ? (int) round($maxScore * 0.75) : (int) round($maxScore * 0.4);

            return [
                'score' => $score,
                'ai_feedback' => 'Submission recorded. Configure GEMINI_API_KEY in .env for detailed AI formative feedback.',
            ];
        }

        $matched = $criteriaWords->filter(fn (string $word) => str_contains($answerLower, $word))->count();
        $ratio = min(1.0, $matched / max(1, min(8, $criteriaWords->count())));
        $lengthBonus = mb_strlen(trim($submittedAnswer)) >= 60 ? 0.1 : 0.0;
        $score = (int) round($maxScore * min(1.0, ($ratio * 0.9) + $lengthBonus));

        $feedback = $score >= (int) round($maxScore * 0.75)
            ? 'Strong analytical response covering the core security concepts and mitigations. Review edge cases to deepen your defense-in-depth reasoning.'
            : 'Good initial direction, though key security concepts or defensive controls are still missing. Revisit the module objectives and connect the root cause to concrete mitigations.';

        return [
            'score' => $score,
            'ai_feedback' => $feedback.' (Set GEMINI_API_KEY in .env for full Gemini-powered rubric evaluation.)',
        ];
    }
}
