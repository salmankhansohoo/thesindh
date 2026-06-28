<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class DeepLProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.deepl.api_key', '');
        $this->baseUrl = $baseUrl ?? config('ai.providers.deepl.base_url', 'https://api.deepl.com/v2');
    }

    public function getName(): string  { return 'DeepL'; }
    public function getKey(): string   { return 'deepl'; }
    public function getModel(): string { return 'deepl-translate'; }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey);
    }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $results = $this->batchTranslate([$text], $targetLanguage, $sourceLanguage);
        return $results[0] ?? '';
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        $params = [
            'text'        => array_values($texts),
            'target_lang' => strtoupper($targetLanguage),
        ];

        if ($sourceLanguage !== 'auto') {
            $params['source_lang'] = strtoupper($sourceLanguage);
        }

        $response = Http::withHeaders([
            'Authorization' => "DeepL-Auth-Key {$this->apiKey}",
        ])->timeout(30)->post("{$this->baseUrl}/translate", $params);

        if (!$response->successful()) {
            throw new \RuntimeException("DeepL API error: " . $response->body());
        }

        $translations = $response->json('translations') ?? [];
        return array_map(fn($t) => $t['text'] ?? '', $translations);
    }
}
