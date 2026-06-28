<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.gemini.api_key', '');
        $this->model   = $model   ?? config('ai.providers.gemini.model', 'gemini-2.0-flash');
        $this->baseUrl = $baseUrl ?? config('ai.providers.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta/models');
    }

    public function getName(): string { return 'Google Gemini'; }
    public function getKey(): string  { return 'gemini'; }
    public function getModel(): string { return $this->model; }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $prompt = $this->buildPrompt($text, $targetLanguage, $sourceLanguage);

        $response = Http::timeout(30)->post(
            "{$this->baseUrl}/{$this->model}:generateContent?key={$this->apiKey}",
            [
                'contents' => [[
                    'parts' => [['text' => $prompt]],
                ]],
                'generationConfig' => [
                    'temperature'     => 0.2,
                    'maxOutputTokens' => 2048,
                ],
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException("Gemini API error: " . $response->body());
        }

        return trim($response->json('candidates.0.content.parts.0.text') ?? '');
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        $numbered = array_map(
            fn($i, $t) => ($i + 1) . '. ' . $t,
            array_keys($texts),
            array_values($texts)
        );

        $prompt = "Translate the following numbered items from {$sourceLanguage} to {$targetLanguage}.\n"
            . "Return ONLY the translated items, each on its own line starting with its number and period.\n"
            . "Do not add any explanations.\n\n"
            . implode("\n", $numbered);

        $response = Http::timeout(60)->post(
            "{$this->baseUrl}/{$this->model}:generateContent?key={$this->apiKey}",
            [
                'contents' => [[
                    'parts' => [['text' => $prompt]],
                ]],
                'generationConfig' => ['temperature' => 0.2, 'maxOutputTokens' => 4096],
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException("Gemini API error: " . $response->body());
        }

        $raw = $response->json('candidates.0.content.parts.0.text') ?? '';
        return $this->parseNumberedResponse($raw, count($texts));
    }

    private function buildPrompt(string $text, string $target, string $source): string
    {
        return "Translate the following text from {$source} to {$target}.\n"
            . "Return ONLY the translated text, nothing else.\n\n"
            . $text;
    }

    private function parseNumberedResponse(string $raw, int $count): array
    {
        $results = [];
        foreach (explode("\n", $raw) as $line) {
            if (preg_match('/^(\d+)\.\s+(.+)/', trim($line), $m)) {
                $idx = (int)$m[1] - 1;
                if ($idx >= 0 && $idx < $count) {
                    $results[$idx] = trim($m[2]);
                }
            }
        }
        // Fill blanks to preserve order
        return array_map(fn($i) => $results[$i] ?? '', range(0, $count - 1));
    }
}
