<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class AnthropicProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.anthropic.api_key', '');
        $this->model   = $model   ?? config('ai.providers.anthropic.model', 'claude-3-haiku-20240307');
        $this->baseUrl = $baseUrl ?? config('ai.providers.anthropic.base_url', 'https://api.anthropic.com/v1');
    }

    public function getName(): string  { return 'Anthropic Claude'; }
    public function getKey(): string   { return 'anthropic'; }
    public function getModel(): string { return $this->model; }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $response = Http::withHeaders([
            'x-api-key'         => $this->apiKey,
            'anthropic-version' => '2023-06-01',
        ])->timeout(30)->post("{$this->baseUrl}/messages", [
            'model'      => $this->model,
            'max_tokens' => 2048,
            'messages'   => [[
                'role'    => 'user',
                'content' => "Translate the following from {$sourceLanguage} to {$targetLanguage}. Return ONLY the translation.\n\n{$text}",
            ]],
        ]);

        if (!$response->successful()) {
            throw new \RuntimeException("Anthropic API error: " . $response->body());
        }

        return trim($response->json('content.0.text') ?? '');
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        $numbered = array_map(
            fn($i, $t) => ($i + 1) . '. ' . $t,
            array_keys($texts),
            array_values($texts)
        );

        $prompt = "Translate the following numbered items from {$sourceLanguage} to {$targetLanguage}.\n"
            . "Return ONLY the numbered translated lines.\n\n"
            . implode("\n", $numbered);

        $response = Http::withHeaders([
            'x-api-key'         => $this->apiKey,
            'anthropic-version' => '2023-06-01',
        ])->timeout(60)->post("{$this->baseUrl}/messages", [
            'model'      => $this->model,
            'max_tokens' => 4096,
            'messages'   => [['role' => 'user', 'content' => $prompt]],
        ]);

        if (!$response->successful()) {
            throw new \RuntimeException("Anthropic API error: " . $response->body());
        }

        $raw = $response->json('content.0.text') ?? '';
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
