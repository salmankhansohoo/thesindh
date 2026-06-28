<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class LibreTranslateProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.libretranslate.api_key', '');
        $this->baseUrl = rtrim($baseUrl ?? config('ai.providers.libretranslate.base_url', 'https://libretranslate.com'), '/');
    }

    public function getName(): string  { return 'LibreTranslate'; }
    public function getKey(): string   { return 'libretranslate'; }
    public function getModel(): string { return 'libre-translate'; }

    public function isAvailable(): bool
    {
        return !empty($this->baseUrl);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $payload = [
            'q'      => $text,
            'source' => $sourceLanguage,
            'target' => $targetLanguage,
            'format' => 'text',
        ];

        if (!empty($this->apiKey)) {
            $payload['api_key'] = $this->apiKey;
        }

        $response = Http::timeout(30)->post("{$this->baseUrl}/translate", $payload);

        if (!$response->successful()) {
            throw new \RuntimeException("LibreTranslate error: " . $response->body());
        }

        return $response->json('translatedText') ?? '';
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        return array_map(fn($text) => $this->translate($text, $targetLanguage, $sourceLanguage), $texts);
    }
}
