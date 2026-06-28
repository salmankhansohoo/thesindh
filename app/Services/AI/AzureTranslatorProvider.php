<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use Illuminate\Support\Facades\Http;

class AzureTranslatorProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $region;
    private string $baseUrl;

    public function __construct(?string $apiKey = null, ?string $model = null, ?string $baseUrl = null)
    {
        $this->apiKey  = $apiKey  ?? config('ai.providers.azure.api_key', '');
        $this->region  = config('ai.providers.azure.region', 'eastus');
        $this->baseUrl = $baseUrl ?? config('ai.providers.azure.base_url', 'https://api.cognitive.microsofttranslator.com');
    }

    public function getName(): string  { return 'Azure Translator'; }
    public function getKey(): string   { return 'azure'; }
    public function getModel(): string { return 'azure-cognitive-translate'; }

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
        $body = array_map(fn($t) => ['Text' => $t], array_values($texts));

        $response = Http::withHeaders([
            'Ocp-Apim-Subscription-Key'    => $this->apiKey,
            'Ocp-Apim-Subscription-Region' => $this->region,
        ])->timeout(30)->post("{$this->baseUrl}/translate", $body, [
            'query' => [
                'api-version' => '3.0',
                'from'        => $sourceLanguage,
                'to'          => $targetLanguage,
            ],
        ]);

        if (!$response->successful()) {
            throw new \RuntimeException("Azure Translator API error: " . $response->body());
        }

        $data = $response->json() ?? [];
        return array_map(fn($item) => $item['translations'][0]['text'] ?? '', $data);
    }
}
