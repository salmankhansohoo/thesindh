<?php

namespace App\Services\AI;

use App\Contracts\AIProviderInterface;
use App\Models\AIProviderConfig;
use App\Models\AITranslationActivity;
use App\Models\ContentManager;
use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\Language;
use App\Models\TranslatableContent;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class AITranslationService
{
    private array $providerMap = [
        'gemini'         => GeminiProvider::class,
        'openai'         => OpenAIProvider::class,
        'anthropic'      => AnthropicProvider::class,
        'deepl'          => DeepLProvider::class,
        'azure'          => AzureTranslatorProvider::class,
        'libretranslate' => LibreTranslateProvider::class,
        'mymemory'       => MyMemoryProvider::class,
    ];

    public function getProvider(?string $key = null): AIProviderInterface
    {
        $key ??= AIProviderConfig::getDefaultProvider();
        $class = $this->providerMap[$key] ?? null;

        if (!$class) {
            // Custom provider — use generic HTTP provider
            $dbConfig = AIProviderConfig::forKey($key);
            if (!$dbConfig) {
                $key   = 'gemini';
                $class = GeminiProvider::class;
            } else {
                return new GenericHttpProvider($dbConfig);
            }
        }

        // Check if there's a DB override for this provider
        $dbConfig = AIProviderConfig::forKey($key);
        if ($dbConfig && $dbConfig->hasApiKey()) {
            return new $class($dbConfig->getDecryptedApiKey(), $dbConfig->model, $dbConfig->base_url);
        }

        return app($class);
    }

    /** Return all enabled providers with availability flags */
    public function getAllProviders(): array
    {
        if (! AIProviderConfig::tableAvailable()) {
            return [];
        }

        $dbEnabled = AIProviderConfig::where('is_enabled', true)->get()->keyBy('key');

        return collect($dbEnabled)->map(function ($dbConfig) {
            $class    = $this->providerMap[$dbConfig->key] ?? null;
            $apiKey   = $dbConfig->getDecryptedApiKey();
            $available = !empty($apiKey) || in_array($dbConfig->key, ['libretranslate', 'mymemory']);

            if ($class) {
                try {
                    $provider = $apiKey
                        ? new $class($apiKey, $dbConfig->model, $dbConfig->base_url)
                        : app($class);
                    return [
                        'key'       => $dbConfig->key,
                        'name'      => $dbConfig->name ?: $provider->getName(),
                        'model'     => $dbConfig->model ?: $provider->getModel(),
                        'available' => $provider->isAvailable() || $available,
                    ];
                } catch (\Exception $e) {
                    // fall through to generic
                }
            }

            return [
                'key'       => $dbConfig->key,
                'name'      => $dbConfig->name,
                'model'     => $dbConfig->model ?? 'custom',
                'available' => $available,
            ];
        })->values()->toArray();
    }

    /**
     * Translate a single model item for a specific language.
     * Persists the translation and creates an activity record.
     */
    public function translateItem(
        object $item,
        Language $targetLanguage,
        ?string $providerKey = null,
        string $sourceLanguage = 'en'
    ): array {
        $provider = $this->getProvider($providerKey);
        $fields   = $item->getTranslatableFields();
        $userId   = Auth::id();
        $results  = [];

        foreach ($fields as $field) {
            $original = $item->{$field} ?? '';
            if (empty($original)) {
                continue;
            }

            $activity = AITranslationActivity::create([
                'provider'        => $provider->getKey(),
                'ai_model'        => $provider->getModel(),
                'source_language' => $sourceLanguage,
                'target_language' => $targetLanguage->code,
                'model_type'      => get_class($item),
                'model_id'        => $item->id,
                'field_name'      => $field,
                'original_text'   => $original,
                'status'          => 'processing',
                'triggered_by'    => $userId,
            ]);

            try {
                $translated = $provider->translate($original, $targetLanguage->code, $sourceLanguage);

                TranslatableContent::updateOrCreate(
                    [
                        'translatable_type' => get_class($item),
                        'translatable_id'   => $item->id,
                        'language_id'       => $targetLanguage->id,
                        'field_name'        => $field,
                    ],
                    [
                        'field_value'      => $translated,
                        'is_ai_translated' => true,
                        'ai_provider'      => $provider->getKey(),
                        'ai_model'         => $provider->getModel(),
                        'created_by'       => $userId,
                        'updated_by'       => $userId,
                    ]
                );

                $activity->update(['status' => 'completed', 'translated_text' => $translated]);
                $results[$field] = $translated;
            } catch (\Throwable $e) {
                $activity->update(['status' => 'failed', 'error_message' => $e->getMessage()]);
                Log::error("AI translation failed: {$e->getMessage()}", compact('field', 'item'));
            }
        }

        return $results;
    }

    /**
     * Translate ALL items of a model type for a target language.
     * Returns a summary array.
     */
    public function translateAll(
        string $modelClass,
        Language $targetLanguage,
        ?string $providerKey = null,
        string $sourceLanguage = 'en',
        bool $skipExisting = true
    ): array {
        $items     = $modelClass::all();
        $provider  = $this->getProvider($providerKey);
        $batchSize = (int)config('ai.batch_size', 10);
        $total     = 0;
        $failed    = 0;
        $skipped   = 0;
        $userId    = Auth::id();

        foreach ($items->chunk($batchSize) as $chunk) {
            $texts  = [];
            $meta   = [];

            foreach ($chunk as $item) {
                foreach ($item->getTranslatableFields() as $field) {
                    $original = $item->{$field} ?? '';
                    if (empty($original)) {
                        $skipped++;
                        continue;
                    }

                    if ($skipExisting) {
                        $exists = TranslatableContent::where('translatable_type', get_class($item))
                            ->where('translatable_id', $item->id)
                            ->where('language_id', $targetLanguage->id)
                            ->where('field_name', $field)
                            ->whereNotNull('field_value')
                            ->exists();

                        if ($exists) {
                            $skipped++;
                            continue;
                        }
                    }

                    $texts[] = $original;
                    $meta[]  = ['item' => $item, 'field' => $field];
                }
            }

            if (empty($texts)) {
                continue;
            }

            // Log activities as pending
            $activities = [];
            foreach ($meta as $i => $m) {
                $activities[$i] = AITranslationActivity::create([
                    'provider'        => $provider->getKey(),
                    'ai_model'        => $provider->getModel(),
                    'source_language' => $sourceLanguage,
                    'target_language' => $targetLanguage->code,
                    'model_type'      => get_class($m['item']),
                    'model_id'        => $m['item']->id,
                    'field_name'      => $m['field'],
                    'original_text'   => $texts[$i],
                    'status'          => 'processing',
                    'triggered_by'    => $userId,
                ]);
            }

            try {
                $translated = $provider->batchTranslate($texts, $targetLanguage->code, $sourceLanguage);

                foreach ($meta as $i => $m) {
                    $value = $translated[$i] ?? '';

                    if (empty($value)) {
                        $activities[$i]->update(['status' => 'failed', 'error_message' => 'Empty translation returned']);
                        $failed++;
                        continue;
                    }

                    TranslatableContent::updateOrCreate(
                        [
                            'translatable_type' => get_class($m['item']),
                            'translatable_id'   => $m['item']->id,
                            'language_id'       => $targetLanguage->id,
                            'field_name'        => $m['field'],
                        ],
                        [
                            'field_value'      => $value,
                            'is_ai_translated' => true,
                            'ai_provider'      => $provider->getKey(),
                            'ai_model'         => $provider->getModel(),
                            'created_by'       => $userId,
                            'updated_by'       => $userId,
                        ]
                    );

                    $activities[$i]->update(['status' => 'completed', 'translated_text' => $value]);
                    $total++;
                }
            } catch (\Throwable $e) {
                foreach ($activities as $act) {
                    $act->update(['status' => 'failed', 'error_message' => $e->getMessage()]);
                }
                $failed += count($meta);
                Log::error("AI bulk translate failed: " . $e->getMessage());
            }
        }

        return compact('total', 'failed', 'skipped');
    }

    /**
     * Translate all Content Manager entries across all content types.
     * Iterates through per-content-type tables (content_post, content_page, etc.)
     * and translates text-like fields.
     */
    public function translateAllContentManager(
        Language $targetLanguage,
        ?string $providerKey = null,
        string $sourceLanguage = 'en',
        bool $skipExisting = true,
        ?string $contentTypeApiId = null
    ): array {
        $provider   = $this->getProvider($providerKey);
        $batchSize  = (int)config('ai.batch_size', 10);
        $total      = 0;
        $failed     = 0;
        $skipped    = 0;
        $userId     = Auth::id();
        $textTypes  = ['text', 'string', 'richtext', 'textarea', 'markdown', 'excerpt'];

        $query = ContentType::with(['contentTypeFields' => function ($q) use ($textTypes) {
            $q->whereIn('type', $textTypes);
        }]);

        // Filter to a single content type when a specific api_id is given
        if ($contentTypeApiId !== null) {
            $query->where('api_id', $contentTypeApiId);
        }

        $contentTypes = $query->get();

        foreach ($contentTypes as $ct) {
            $tableName        = $ct->table_name ?: ('content_' . $ct->api_id);
            $translatableFields = $ct->contentTypeFields->pluck('api_id')->toArray();

            if (empty($translatableFields) || !Schema::hasTable($tableName)) {
                continue;
            }

            // Load entries, exclude soft-deleted
            $hasSoftDelete = Schema::hasColumn($tableName, 'deleted_at');
            $query = DB::table($tableName);
            if ($hasSoftDelete) {
                $query->whereNull('deleted_at');
            }
            $entries = $query->get();

            foreach ($entries->chunk($batchSize) as $chunk) {
                $texts = [];
                $meta  = [];

                foreach ($chunk as $entry) {
                    foreach ($translatableFields as $field) {
                        $original = $entry->{$field} ?? '';
                        if (empty(trim((string)$original))) {
                            $skipped++;
                            continue;
                        }

                        if ($skipExisting) {
                            $exists = TranslatableContent::where('translatable_type', ContentManager::class)
                                ->where('translatable_id', $entry->id)
                                ->where('language_id', $targetLanguage->id)
                                ->where('field_name', $field)
                                ->whereNotNull('field_value')
                                ->exists();

                            if ($exists) {
                                $skipped++;
                                continue;
                            }
                        }

                        $texts[] = $original;
                        $meta[]  = ['entry_id' => $entry->id, 'field' => $field, 'content_type' => $ct->name];
                    }
                }

                if (empty($texts)) {
                    continue;
                }

                $activities = [];
                foreach ($meta as $i => $m) {
                    $activities[$i] = AITranslationActivity::create([
                        'provider'        => $provider->getKey(),
                        'ai_model'        => $provider->getModel(),
                        'source_language' => $sourceLanguage,
                        'target_language' => $targetLanguage->code,
                        'model_type'      => ContentManager::class,
                        'model_id'        => $m['entry_id'],
                        'field_name'      => $m['field'],
                        'original_text'   => $texts[$i],
                        'status'          => 'processing',
                        'triggered_by'    => $userId,
                    ]);
                }

                try {
                    $translated = $provider->batchTranslate($texts, $targetLanguage->code, $sourceLanguage);

                    foreach ($meta as $i => $m) {
                        $value = $translated[$i] ?? '';

                        if (empty($value)) {
                            $activities[$i]->update(['status' => 'failed', 'error_message' => 'Empty translation returned']);
                            $failed++;
                            continue;
                        }

                        TranslatableContent::updateOrCreate(
                            [
                                'translatable_type' => ContentManager::class,
                                'translatable_id'   => $m['entry_id'],
                                'language_id'       => $targetLanguage->id,
                                'field_name'        => $m['field'],
                            ],
                            [
                                'field_value'      => $value,
                                'is_ai_translated' => true,
                                'ai_provider'      => $provider->getKey(),
                                'ai_model'         => $provider->getModel(),
                                'created_by'       => $userId,
                                'updated_by'       => $userId,
                            ]
                        );

                        $activities[$i]->update(['status' => 'completed', 'translated_text' => $value]);
                        $total++;
                    }
                } catch (\Throwable $e) {
                    foreach ($activities as $act) {
                        $act->update(['status' => 'failed', 'error_message' => $e->getMessage()]);
                    }
                    $failed += count($meta);
                    Log::error("AI content manager translate failed: " . $e->getMessage());
                }
            }
        }

        return compact('total', 'failed', 'skipped');
    }
}
