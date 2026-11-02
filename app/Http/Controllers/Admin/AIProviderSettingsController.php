<?php

namespace App\Http\Controllers\Admin;

use App\Rules\PublicHttpsUrl;
use App\Http\Controllers\Controller;
use App\Models\AIProviderConfig;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Inertia\Inertia;

class AIProviderSettingsController extends Controller
{
    // ── Static catalog of built-in providers ──────────────────────

    public static array $CATALOG = [
        'gemini' => [
            'key'         => 'gemini',
            'name'        => 'Google Gemini',
            'description' => 'Googles multimodal AI model. gemini-1.5-flash is free tier.',
            'api_key_url' => 'https://aistudio.google.com/app/apikey',
            'is_free'     => false,
            'has_free_tier' => true,
            'models'      => ['gemini-2.0-flash', 'gemini-1.5-flash-002', 'gemini-1.5-flash-8b', 'gemini-1.5-pro-002', 'gemini-1.0-pro'],
            'default_model' => 'gemini-2.0-flash',
            'default_base_url' => 'https://generativelanguage.googleapis.com/v1beta/models',
            'extra_fields' => [],
        ],
        'openai' => [
            'key'         => 'openai',
            'name'        => 'OpenAI GPT',
            'description' => 'ChatGPT models by OpenAI. gpt-4o-mini is most cost-effective.',
            'api_key_url' => 'https://platform.openai.com/api-keys',
            'is_free'     => false,
            'has_free_tier' => false,
            'models'      => ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
            'default_model' => 'gpt-4o-mini',
            'default_base_url' => 'https://api.openai.com/v1',
            'extra_fields' => [],
        ],
        'anthropic' => [
            'key'         => 'anthropic',
            'name'        => 'Anthropic Claude',
            'description' => 'Claudes language models. claude-3-haiku is the fastest & cheapest.',
            'api_key_url' => 'https://console.anthropic.com/settings/keys',
            'is_free'     => false,
            'has_free_tier' => false,
            'models'      => ['claude-3-5-haiku-latest', 'claude-3-5-sonnet-latest', 'claude-3-haiku-20240307', 'claude-3-sonnet-20240229'],
            'default_model' => 'claude-3-haiku-20240307',
            'default_base_url' => 'https://api.anthropic.com/v1',
            'extra_fields' => [],
        ],
        'deepl' => [
            'key'         => 'deepl',
            'name'        => 'DeepL',
            'description' => 'Dedicated neural translation service. Free tier up to 500K chars/mo.',
            'api_key_url' => 'https://www.deepl.com/pro-api',
            'is_free'     => false,
            'has_free_tier' => true,
            'models'      => [],
            'default_model' => null,
            'default_base_url' => 'https://api-free.deepl.com/v2',
            'extra_fields' => ['free_tier'],
        ],
        'azure' => [
            'key'         => 'azure',
            'name'        => 'Azure Translator',
            'description' => 'Microsoft Azure Cognitive Translator. Free tier: 2M chars/mo.',
            'api_key_url' => 'https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation',
            'is_free'     => false,
            'has_free_tier' => true,
            'models'      => [],
            'default_model' => null,
            'default_base_url' => 'https://api.cognitive.microsofttranslator.com',
            'extra_fields' => ['region'],
        ],
        'libretranslate' => [
            'key'         => 'libretranslate',
            'name'        => 'LibreTranslate',
            'description' => 'Free, open-source translation API. No API key required on public instances.',
            'api_key_url' => 'https://libretranslate.com/',
            'is_free'     => true,
            'has_free_tier' => true,
            'models'      => [],
            'default_model' => null,
            'default_base_url' => 'https://libretranslate.com',
            'extra_fields' => ['base_url'],
        ],
        'mymemory' => [
            'key'         => 'mymemory',
            'name'        => 'MyMemory',
            'description' => 'Completely free up to 5,000 chars/day. No API key required.',
            'api_key_url' => 'https://mymemory.translated.net/doc/usagelimits.php',
            'is_free'     => true,
            'has_free_tier' => true,
            'models'      => [],
            'default_model' => null,
            'default_base_url' => 'https://api.mymemory.translated.net',
            'extra_fields' => [],
        ],
    ];

    // ── Page ──────────────────────────────────────────────────────

    public function index(): \Inertia\Response
    {
        $migrationRequired = ! AIProviderConfig::tableAvailable();
        $dbConfigs = $migrationRequired
            ? collect()
            : AIProviderConfig::all()->keyBy('key');

        $providers = collect(self::$CATALOG)->map(function ($cat) use ($dbConfigs) {
            $db = $dbConfigs->get($cat['key']);
            return [
                ...$cat,
                'api_key_set'  => $db ? $db->hasApiKey() : false,
                'model'        => $db?->model ?? $cat['default_model'],
                'base_url'     => $db?->base_url ?? $cat['default_base_url'],
                'is_enabled'   => $db?->is_enabled ?? false,
                'extra'        => $db?->extra ?? [],
            ];
        })->values();

        $customProviders = $dbConfigs->filter(fn($c) => $c->is_custom)->map(fn($c) => [
            'key'         => $c->key,
            'name'        => $c->name,
            'description' => 'Custom provider',
            'api_key_url' => null,
            'is_free'     => false,
            'has_free_tier' => false,
            'models'      => [],
            'default_model' => $c->model,
            'base_url'    => $c->base_url,
            'is_enabled'  => $c->is_enabled,
            'is_custom'   => true,
            'api_key_set' => $c->hasApiKey(),
            'extra'       => $c->extra ?? [],
        ])->values();

        return Inertia::render('Admin/Settings/AIProviders', [
            'providers'      => $providers,
            'customProviders' => $customProviders,
            'activeProvider' => AIProviderConfig::getDefaultProvider(),
            'migrationRequired' => $migrationRequired,
        ]);
    }

    protected function ensureProviderTable(): ?\Illuminate\Http\JsonResponse
    {
        if (AIProviderConfig::tableAvailable()) {
            return null;
        }

        return response()->json([
            'success' => false,
            'message' => 'AI provider storage is not ready. Run `php artisan migrate` on the server.',
        ], 503);
    }

    // ── Save a single provider config ─────────────────────────────

    public function update(Request $request, string $key): \Illuminate\Http\JsonResponse
    {
        if ($response = $this->ensureProviderTable()) {
            return $response;
        }

        $data = $request->validate([
            'name'       => 'nullable|string|max:120',
            'api_key'    => 'nullable|string',
            'model'      => 'nullable|string|max:120',
            'base_url'   => ['nullable', 'url', 'max:255', new PublicHttpsUrl],
            'is_enabled' => 'required|boolean',
            'extra'      => 'nullable|array',
        ]);

        $isCustom = !array_key_exists($key, self::$CATALOG);

        $config = AIProviderConfig::firstOrNew(['key' => $key]);
        $config->name       = $data['name'] ?? self::$CATALOG[$key]['name'] ?? $key;
        $config->model      = $data['model'] ?? null;
        $config->base_url   = $data['base_url'] ?? null;
        $config->is_enabled = $data['is_enabled'];
        $config->is_custom  = $isCustom;
        $config->extra      = $data['extra'] ?? null;

        // Only update the API key if a new one was provided
        if (!empty($data['api_key'])) {
            $config->api_key = Crypt::encryptString($data['api_key']);
        }

        $config->save();

        return response()->json(['success' => true, 'message' => "{$config->name} settings saved."]);
    }

    // ── Add custom provider ───────────────────────────────────────

    public function storeCustom(Request $request): \Illuminate\Http\JsonResponse
    {
        if ($response = $this->ensureProviderTable()) {
            return $response;
        }

        $data = $request->validate([
            'name'     => 'required|string|max:120',
            'base_url' => ['required', 'url', 'max:255', new PublicHttpsUrl],
            'api_key'  => 'nullable|string',
            'model'    => 'nullable|string|max:120',
        ]);

        // Derive a slug key from the name
        $key = 'custom_' . preg_replace('/[^a-z0-9]/', '_', strtolower($data['name']));
        if (AIProviderConfig::where('key', $key)->exists()) {
            $key .= '_' . time();
        }

        $config = AIProviderConfig::create([
            'key'        => $key,
            'name'       => $data['name'],
            'base_url'   => $data['base_url'],
            'model'      => $data['model'] ?? null,
            'api_key'    => !empty($data['api_key']) ? Crypt::encryptString($data['api_key']) : null,
            'is_enabled' => true,
            'is_custom'  => true,
        ]);

        return response()->json(['success' => true, 'key' => $config->key, 'message' => "{$config->name} added successfully."]);
    }

    // ── Delete custom provider ────────────────────────────────────

    public function destroy(string $key): \Illuminate\Http\JsonResponse
    {
        if ($response = $this->ensureProviderTable()) {
            return $response;
        }

        $config = AIProviderConfig::where('key', $key)->where('is_custom', true)->firstOrFail();
        $config->delete();

        return response()->json(['success' => true, 'message' => 'Custom provider removed.']);
    }

    // ── Whether a provider has a key, showing only its last four characters ──

    public function getApiKey(string $key): \Illuminate\Http\JsonResponse
    {
        if (! AIProviderConfig::tableAvailable()) {
            return response()->json(['api_key' => null]);
        }

        $config = AIProviderConfig::where('key', $key)->first();
        if (!$config) {
            return response()->json(['api_key' => null]);
        }
        // Stored keys are never sent back to the browser in full.
        $apiKey = (string) $config->getDecryptedApiKey();

        return response()->json([
            'api_key' => $apiKey === '' ? null : '••••'.substr($apiKey, -4),
            'api_key_set' => $apiKey !== '',
        ]);
    }

    // ── Fetch available models from provider API at runtime ───────

    public function fetchModels(string $key): \Illuminate\Http\JsonResponse
    {
        if (! AIProviderConfig::tableAvailable()) {
            return response()->json(['error' => 'AI provider storage is not ready. Run migrations first.'], 503);
        }

        $config = AIProviderConfig::where('key', $key)->first();
        $apiKey = $config?->getDecryptedApiKey();

        if (empty($apiKey) && !in_array($key, ['libretranslate', 'mymemory'], true)) {
            return response()->json(['error' => 'No API key configured for this provider.'], 422);
        }

        try {
            $models = match ($key) {
                'gemini'    => $this->fetchGeminiModels($apiKey),
                'openai'    => $this->fetchOpenAIModels($apiKey, $config?->base_url),
                'anthropic' => $this->fetchAnthropicModels($apiKey, $config?->base_url),
                default     => throw new \RuntimeException("Model fetching is not supported for {$key}."),
            };

            return response()->json(['models' => $models]);
        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }
    }

    private function fetchGeminiModels(string $apiKey): array
    {
        $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
        $response = \App\Services\AI\OutboundHttp::client()->timeout(10)
            ->get($baseUrl, ['key' => $apiKey, 'pageSize' => 100]);

        if (!$response->successful()) {
            throw new \RuntimeException('Gemini API error: ' . $response->json('error.message', 'HTTP '.$response->status()));
        }

        return collect($response->json('models', []))
            ->filter(fn($m) => in_array('generateContent', $m['supportedGenerationMethods'] ?? [], true))
            ->map(fn($m) => str_replace('models/', '', $m['name']))
            ->sort()
            ->values()
            ->toArray();
    }

    private function fetchOpenAIModels(string $apiKey, ?string $baseUrl): array
    {
        $url = rtrim($baseUrl ?? 'https://api.openai.com/v1', '/') . '/models';
        $response = \App\Services\AI\OutboundHttp::client()->withToken($apiKey)->timeout(10)->get($url);

        if (!$response->successful()) {
            throw new \RuntimeException('OpenAI API error: ' . $response->json('error.message', 'HTTP '.$response->status()));
        }

        return collect($response->json('data', []))
            ->pluck('id')
            ->filter(fn($id) => str_starts_with($id, 'gpt-') || str_contains($id, 'o1') || str_contains($id, 'o3'))
            ->sort()
            ->values()
            ->toArray();
    }

    private function fetchAnthropicModels(string $apiKey, ?string $baseUrl): array
    {
        $url = rtrim($baseUrl ?? 'https://api.anthropic.com/v1', '/') . '/models';
        $response = \App\Services\AI\OutboundHttp::client()->withHeaders([
            'x-api-key'         => $apiKey,
            'anthropic-version' => '2023-06-01',
        ])->timeout(10)->get($url);

        if (!$response->successful()) {
            throw new \RuntimeException('Anthropic API error: ' . $response->json('error.message', 'HTTP '.$response->status()));
        }

        return collect($response->json('data', []))
            ->pluck('id')
            ->sort()
            ->values()
            ->toArray();
    }
}
