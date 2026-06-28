<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class MyMemoryProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? '';
        $this->baseUrl = rtrim($baseUrl ?? 'https://api.mymemory.translated.net', '/');
    }

    public function getName(): string  { return 'MyMemory'; }
    public function getKey(): string   { return 'mymemory'; }
    public function getModel(): string { return 'mymemory-free'; }

    public function isAvailable(): bool { return true; }

    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string
    {
        $params = [
            'q'        => $text,
            'langpair' => "{$sourceLanguage}|{$targetLanguage}",
        ];

        if (!empty($this->apiKey)) {
            $params['key'] = $this->apiKey;
        }

        $response = Http::timeout(30)->get("{$this->baseUrl}/get", $params);

        if (!$response->successful()) {
            throw new \RuntimeException("MyMemory error: " . $response->body());
        }

        $data = $response->json();
        if (($data['responseStatus'] ?? 0) !== 200) {
            throw new \RuntimeException("MyMemory error: " . ($data['responseDetails'] ?? 'Unknown error'));
        }

        return $data['responseData']['translatedText'] ?? '';
    }

    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array
    {
        return array_map(fn($text) => $this->translate($text, $targetLanguage, $sourceLanguage), $texts);
    }
}
