<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AITranslationActivity;
use App\Models\Category;
use App\Models\ContentManager;
use App\Models\ContentType;
use App\Models\Language;
use App\Models\Tag;
use App\Models\TranslatableContent;
use App\Services\AI\AITranslationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AITranslationController extends Controller
{
    private array $modelMap = [
        'categories'    => Category::class,
        'tags'          => Tag::class,
        'content_types' => ContentType::class,
    ];

    // Model types that require custom translation logic (not in modelMap)
    private array $customTypes = ['content_manager'];

    public function __construct(private AITranslationService $service) {}

    // ── Provider list ──────────────────────────────────────────────

    public function providers(): \Illuminate\Http\JsonResponse
    {
        return response()->json([
            'providers'        => $this->service->getAllProviders(),
            'active_provider'  => \App\Models\AIProviderConfig::getDefaultProvider(),
        ]);
    }

    // ── Content types with translatable fields ────────────────────

    public function contentTypeList(): \Illuminate\Http\JsonResponse
    {
        $textTypes = ['text', 'string', 'richtext', 'textarea', 'markdown', 'excerpt'];

        $types = ContentType::with(['contentTypeFields' => function ($q) use ($textTypes) {
            $q->whereIn('type', $textTypes)->orderBy('order');
        }])->get()->map(function ($ct) {
            return [
                'key'    => 'cm:' . $ct->api_id,
                'label'  => $ct->name,
                'fields' => $ct->contentTypeFields->pluck('name')->toArray(),
                'api_id' => $ct->api_id,
            ];
        });

        return response()->json(['content_types' => $types]);
    }

    // ── Translate single item ──────────────────────────────────────

    public function translateItem(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'model_type'      => 'required|string|in:' . implode(',', array_keys($this->modelMap)),
            'model_id'        => 'required|integer',
            'target_language' => 'required|string|exists:languages,code',
            'provider'        => 'nullable|string',
        ]);

        $modelClass = $this->modelMap[$data['model_type']];
        $item       = $modelClass::findOrFail($data['model_id']);
        $language   = Language::where('code', $data['target_language'])->firstOrFail();

        $results = $this->service->translateItem(
            $item,
            $language,
            $data['provider'] ?? null
        );

        return response()->json([
            'success'  => true,
            'results'  => $results,
            'message'  => 'Item translated successfully.',
        ]);
    }

    // ── Bulk translate a model type ────────────────────────────────

    public function translateAll(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'model_type'      => 'required|string|max:100',
            'target_language' => 'required|string|exists:languages,code',
            'provider'        => 'nullable|string',
            'skip_existing'   => 'boolean',
        ]);

        $modelType  = $data['model_type'];
        $isCmType   = $modelType === 'content_manager' || str_starts_with($modelType, 'cm:');
        $allTypes   = array_merge(array_keys($this->modelMap), $this->customTypes);

        if (!$isCmType && !in_array($modelType, $allTypes, true)) {
            return response()->json(['error' => 'Invalid model type'], 422);
        }

        $language = Language::where('code', $data['target_language'])->firstOrFail();

        // Content Manager & individual content types — use dedicated method
        if ($isCmType) {
            $apiId   = str_starts_with($modelType, 'cm:') ? substr($modelType, 3) : null;
            $summary = $this->service->translateAllContentManager(
                $language,
                $data['provider'] ?? null,
                'en',
                $data['skip_existing'] ?? true,
                $apiId
            );
        } else {
            $modelClass = $this->modelMap[$modelType];
            $summary = $this->service->translateAll(
                $modelClass,
                $language,
                $data['provider'] ?? null,
                'en',
                $data['skip_existing'] ?? true
            );
        }

        return response()->json([
            'success' => true,
            'summary' => $summary,
            'message' => "Translated {$summary['total']} fields. Skipped: {$summary['skipped']}. Failed: {$summary['failed']}.",
        ]);
    }

    // ── Activity log ──────────────────────────────────────────────

    public function activities(Request $request): \Illuminate\Http\JsonResponse
    {
        $query = AITranslationActivity::with('triggeredBy')
            ->orderByDesc('created_at');

        if ($request->has('provider')) {
            $query->where('provider', $request->provider);
        }
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }
        if ($request->has('target_language')) {
            $query->where('target_language', $request->target_language);
        }
        if ($request->has('model_type')) {
            if ($request->model_type === 'content_manager') {
                $query->where('model_type', ContentManager::class);
            } else {
                $mapped = $this->modelMap[$request->model_type] ?? null;
                if ($mapped) {
                    $query->where('model_type', $mapped);
                }
            }
        }

        $activities = $query->limit(100)->get()->map(function ($a) {
            return [
                'id'              => $a->id,
                'provider'        => $a->provider,
                'ai_model'        => $a->ai_model,
                'source_language' => $a->source_language,
                'target_language' => $a->target_language,
                'model_name'      => class_basename($a->model_type),
                'model_id'        => $a->model_id,
                'field_name'      => $a->field_name,
                'original_text'   => $a->original_text,
                'translated_text' => $a->translated_text,
                'status'          => $a->status,
                'error_message'   => $a->error_message,
                'triggered_by'    => $a->triggeredBy?->name,
                'created_at'      => $a->created_at?->toISOString(),
            ];
        });

        return response()->json([
            'activities' => $activities,
            'stats'      => AITranslationActivity::summaryStats(),
        ]);
    }

    // ── View item with original + translated side-by-side ─────────

    public function viewItem(Request $request, string $model_type, int $model_id): \Illuminate\Http\JsonResponse
    {
        $modelClass = $this->modelMap[$model_type] ?? null;
        if (!$modelClass) {
            return response()->json(['error' => 'Unknown model type'], 404);
        }

        $item      = $modelClass::with('translations.language')->findOrFail($model_id);
        $fields    = $item->getTranslatableFields();
        $languages = Language::active()->get();

        $data = [];
        foreach ($fields as $field) {
            $data[$field] = [
                'original'     => $item->{$field} ?? '',
                'translations' => [],
            ];

            foreach ($languages as $lang) {
                $tc = TranslatableContent::where('translatable_type', $modelClass)
                    ->where('translatable_id', $model_id)
                    ->where('language_id', $lang->id)
                    ->where('field_name', $field)
                    ->first();

                if ($tc) {
                    $data[$field]['translations'][$lang->code] = [
                        'value'          => $tc->field_value,
                        'is_ai'          => (bool)$tc->is_ai_translated,
                        'ai_provider'    => $tc->ai_provider,
                        'language_name'  => $lang->name,
                        'language_flag'  => $lang->flag ?? $lang->flag_emoji ?? '',
                        'updated_at'     => $tc->updated_at?->toISOString(),
                    ];
                }
            }
        }

        return response()->json([
            'item'       => ['id' => $item->id, 'title' => $item->name ?? $item->title ?? "#{$item->id}"],
            'fields'     => $data,
            'languages'  => $languages->map(fn($l) => ['code' => $l->code, 'name' => $l->name]),
            'activities' => AITranslationActivity::where('model_type', $modelClass)
                ->where('model_id', $model_id)
                ->orderByDesc('created_at')
                ->limit(20)
                ->get(['id', 'provider', 'field_name', 'status', 'created_at']),
        ]);
    }

    // ── Settings: update provider key ─────────────────────────────

    public function updateSettings(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'provider' => 'required|string|in:gemini,openai,anthropic,deepl,azure',
            // Keys are written to .env, so only allow characters real API keys use (no whitespace/newlines/quotes).
            'api_key'  => ['nullable', 'string', 'max:512', 'regex:/^[A-Za-z0-9._:\/+=-]+$/'],
        ]);

        // Store in .env at runtime or use a global setting row
        // For now, we verify the provider exists and return a message
        $available = array_keys([
            'gemini' => true, 'openai' => true, 'anthropic' => true,
            'deepl'  => true, 'azure'  => true,
        ]);

        if (!in_array($data['provider'], $available)) {
            return response()->json(['error' => 'Unknown provider'], 422);
        }

        // Write to .env file (simple approach)
        if (!empty($data['api_key'])) {
            $this->writeEnvValue(strtoupper($data['provider']) . '_API_KEY', $data['api_key']);
        }
        $this->writeEnvValue('AI_TRANSLATION_PROVIDER', $data['provider']);

        return response()->json(['success' => true, 'message' => 'AI provider settings saved.']);
    }

    private function writeEnvValue(string $key, string $value): void
    {
        $envPath = base_path('.env');
        $content = file_get_contents($envPath);

        if (preg_match('/[\r\n"\\\\]/', $value) || ! preg_match('/^[A-Z0-9_]+$/', $key)) {
            throw new \InvalidArgumentException('Refusing to write an unsafe value to .env.');
        }

        $line = "{$key}=\"{$value}\"";

        if (preg_match('/^'.preg_quote($key, '/').'=/m', $content)) {
            $content = preg_replace_callback('/^'.preg_quote($key, '/').'=.*/m', fn () => $line, $content);
        } else {
            $content .= PHP_EOL . $line;
        }

        file_put_contents($envPath, $content);
        \Artisan::call('config:clear');
    }

    // ── Clear activity log ─────────────────────────────────────────

    public function clearActivities(Request $request): \Illuminate\Http\JsonResponse
    {
        // Logs are kept until a Super Admin removes them (owner decision A2).
        abort_unless($request->user()?->isSuperAdmin(), 403, 'Only a Super Admin can clear the activity log.');

        $data = $request->validate([
            'status' => 'nullable|string|in:completed,failed,all',
        ]);

        $q = AITranslationActivity::query();
        if (($data['status'] ?? 'all') !== 'all') {
            $q->where('status', $data['status']);
        }
        $deleted = $q->delete();

        return response()->json(['success' => true, 'deleted' => $deleted]);
    }
}
