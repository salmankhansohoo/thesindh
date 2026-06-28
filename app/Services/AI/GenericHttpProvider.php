<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use App\Models\AIProviderConfig;
use Illuminate\Support\Facades\Http;

/**
 * Generic OpenAI-compatible HTTP provider for custom endpoints.
 */
class GenericHttpProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;
    private string $key;
    private string $name;

    public function __construct(AIProviderConfig $config)
    {
        $this->key     = $config->key;
        $this->name    = $config->name;
        $this->apiKey  = $config->getDecryptedApiKey() ?? '';
        $this->model   = $config->model ?? 'default';
        $this->baseUrl = rtrim($config->base_url ?? '', '/');
    }

    public function getName(): string  { return $this->name; }
    public function getKey(): string   { return $this->key; }
    public function getModel(): string { return $this->model; }

    public function isAvailable(): bool
    {
        return !empty($this->baseUrl);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $response = Http::withToken($this->apiKey)
            ->timeout(30)
            ->post("{$this->baseUrl}/chat/completions", [
                'model'    => $this->model,
                'messages' => [
                    ['role' => 'system', 'content' => "You are a translator. Translate text from {$sourceLanguage} to {$targetLanguage}. Return only the translated text."],
                    ['role' => 'user', 'content' => $text],
                ],
                'temperature' => 0.2,
            ]);

        if (!$response->successful()) {
            throw new \RuntimeException("Custom provider error: " . $response->body());
        }

        return trim($response->json('choices.0.message.content') ?? '');
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        return array_map(fn($t) => $this->translate($t, $targetLanguage, $sourceLanguage), $texts);
    }
}
