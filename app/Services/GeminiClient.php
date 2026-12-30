<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GeminiClient
{
    public function isConfigured(): bool
    {
        return filled(config('services.gemini.api_key'));
    }

    public function model(): string
    {
        return (string) config('services.gemini.model', 'gemini-3.5-flash-lite');
    }

    /**
     * Send a server-side request to Google Gemini generateContent REST API.
     *
     * @param  array<int, array{role: string, parts: array<int, array{text: string}>}>  $contents
     * @param  array<string, mixed>  $generationConfig
     * @return array{text: string, token_count: int}
     */
    public function generateContent(
        string $systemInstruction,
        array $contents,
        array $generationConfig = [],
    ): array {
        $apiKey = (string) config('services.gemini.api_key', '');
        if ($apiKey === '') {
            throw new RuntimeException('GEMINI_API_KEY is not configured.');
        }

        $baseUrl = rtrim((string) config('services.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta'), '/');
        $model = $this->model();
        $endpoint = "{$baseUrl}/models/{$model}:generateContent";

        $payload = [
            'systemInstruction' => [
                'parts' => [
                    ['text' => $systemInstruction],
                ],
            ],
            'contents' => $contents,
            'generationConfig' => array_merge([
                'temperature' => 0.4,
                'maxOutputTokens' => 1024,
            ], $generationConfig),
        ];

        $response = Http::timeout(30)
            ->withHeaders([
                'Content-Type' => 'application/json',
                'x-goog-api-key' => $apiKey,
            ])
            ->post($endpoint, $payload);

        if (! $response->successful()) {
            Log::warning('Gemini API request failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('Gemini API error (HTTP '.$response->status().').');
        }

        $data = $response->json();

        $parts = $data['candidates'][0]['content']['parts'] ?? [];
        $text = collect($parts)
            ->pluck('text')
            ->filter()
            ->implode("\n");

        $tokenCount = (int) ($data['usageMetadata']['totalTokenCount'] ?? 0);

        return [
            'text' => trim($text),
            'token_count' => $tokenCount,
        ];
    }
}
