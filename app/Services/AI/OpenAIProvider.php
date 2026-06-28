<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class OpenAIProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.openai.api_key', '');
        $this->model   = $model   ?? config('ai.providers.openai.model', 'gpt-4o-mini');
        $this->baseUrl = $baseUrl ?? config('ai.providers.openai.base_url', 'https://api.openai.com/v1');
    }

    public function getName(): string  { return 'OpenAI'; }
    public function getKey(): string   { return 'openai'; }
    public function getModel(): string { return $this->model; }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $response = Http::withToken($this->apiKey)->timeout(30)->post(
            "{$this->baseUrl}/chat/completions",
            [
                'model' => $this->model,
                'messages' => [
                    [
                        'role'    => 'system',
                        'content' => "You are a professional translator. Translate text from {$sourceLanguage} to {$targetLanguage}. Return ONLY the translation, no explanations.",
                    ],
                    ['role' => 'user', 'content' => $text],
                ],
                'temperature' => 0.2,
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException("OpenAI API error: " . $response->body());
        }

        return trim($response->json('choices.0.message.content') ?? '');
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        $numbered = array_map(
            fn($i, $t) => ($i + 1) . '. ' . $t,
            array_keys($texts),
            array_values($texts)
        );

        $prompt = implode("\n", $numbered);

        $response = Http::withToken($this->apiKey)->timeout(60)->post(
            "{$this->baseUrl}/chat/completions",
            [
                'model' => $this->model,
                'messages' => [
                    [
                        'role'    => 'system',
                        'content' => "You are a professional translator. Translate numbered items from {$sourceLanguage} to {$targetLanguage}. "
                            . "Return ONLY the translated numbered items. Do not add explanations.",
                    ],
                    ['role' => 'user', 'content' => $prompt],
                ],
                'temperature' => 0.2,
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException("OpenAI API error: " . $response->body());
        }

        $raw = $response->json('choices.0.message.content') ?? '';
        return $this->parseNumberedResponse($raw, count($texts));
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
        return array_map(fn($i) => $results[$i] ?? '', range(0, $count - 1));
    }
}
