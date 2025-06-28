<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Language;
use App\Models\TranslatableContent;
use App\Models\Post;
use App\Models\Page;
use App\Models\Category;
use App\Models\Tag;
use App\Models\Font;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class TranslationController extends Controller
{
    /**
     * Display translation dashboard.
     */
    public function index(): Response
    {
        $translationService = app(\App\Services\TranslationService::class);
        $languages = $translationService->getAdminLanguages();
        $defaultLanguage = $translationService->getAdminDefaultLanguage();

        // Calculate comprehensive translation progress
        $modelStats = [
            'posts' => [
                'total' => Post::count(),
                'translated' => Post::whereHas('translations')->count(),
            ],
            'pages' => [
                'total' => Page::count(),
                'translated' => Page::whereHas('translations')->count(),
            ],
            'categories' => [
                'total' => Category::count(),
                'translated' => Category::whereHas('translations')->count(),
            ],
            'tags' => [
                'total' => Tag::count(),
                'translated' => Tag::whereHas('translations')->count(),
            ],
        ];

        // Calculate overall progress
        $totalItems = 0;
        $translatedItems = 0;
        foreach ($modelStats as $stats) {
            $totalItems += $stats['total'];
            $translatedItems += $stats['translated'];
        }

        $overallPercentage = $totalItems > 0 ? ($translatedItems / $totalItems) * 100 : 0;

        // Calculate progress by model
        $byModel = [];
        foreach ($modelStats as $modelType => $stats) {
            $percentage = $stats['total'] > 0 ? ($stats['translated'] / $stats['total']) * 100 : 0;
            $byModel[] = [
                'model_type' => $modelType,
                'model_name' => ucfirst($modelType),
                'total_items' => $stats['total'],
                'translated_items' => $stats['translated'],
                'completion_percentage' => round($percentage, 1),
                'languages' => [], // Can be expanded later for per-language stats
            ];
        }

        // Calculate progress by language
        $byLanguage = [];
        foreach ($languages as $language) {
            $langTranslations = TranslatableContent::where('language_id', $language->id)->count();
            $langPercentage = $totalItems > 0 ? ($langTranslations / $totalItems) * 100 : 0;
            $byLanguage[$language->code] = [
                'total_items' => $totalItems,
                'translated_items' => $langTranslations,
                'completion_percentage' => round($langPercentage, 1),
                'missing_translations' => [], // Can be expanded later
            ];
        }

        $progress = [
            'overall' => [
                'total_items' => $totalItems,
                'translated_items' => $translatedItems,
                'completion_percentage' => round($overallPercentage, 1),
                'missing_translations' => [],
            ],
            'by_model' => $byModel,
            'by_language' => $byLanguage,
        ];

        // Get recent translations
        $recentTranslations = TranslatableContent::with(['language', 'translatable'])
                                                ->orderBy('updated_at', 'desc')
                                                ->limit(10)
                                                ->get()
                                                ->map(function ($translation) {
                                                    return [
                                                        'id' => $translation->id,
                                                        'field_name' => $translation->field_name,
                                                        'field_value' => substr($translation->field_value, 0, 100) . (strlen($translation->field_value) > 100 ? '...' : ''),
                                                        'language' => $translation->language,
                                                        'model_type' => class_basename($translation->translatable_type),
                                                        'model_id' => $translation->translatable_id,
                                                        'updated_at' => $translation->updated_at,
                                                    ];
                                                });

        // Get available fonts for the font settings modal
        $availableFonts = Font::where('is_active', true)->get();

        return Inertia::render('Admin/Translations/Index', [
            'languages' => $languages,
            'defaultLanguage' => $defaultLanguage,
            'progress' => $progress,
            'recentTranslations' => $recentTranslations,
            'availableFonts' => $availableFonts,
        ]);
    }

    /**
     * Display translations for a specific model type.
     */
    public function show(Request $request, string $model): Response
    {
        $modelClass = $this->getModelClass($model);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $translationService = app(\App\Services\TranslationService::class);
        $languages = $translationService->getAdminLanguages();
        $perPage = $request->get('per_page', 15);

        $items = $modelClass::with('translations.language')
                          ->paginate($perPage);

        $translatableFields = (new $modelClass)->getTranslatableFields();

        return Inertia::render('Admin/Translations/Show', [
            'model' => $model,
            'modelClass' => class_basename($modelClass),
            'items' => $items,
            'languages' => $languages,
            'translatableFields' => $translatableFields,
        ]);
    }

    /**
     * Show translation form for a specific item.
     */
    public function edit(string $model, int $id): Response
    {
        $modelClass = $this->getModelClass($model);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $item = $modelClass::with('translations.language')->findOrFail($id);
        $translationService = app(\App\Services\TranslationService::class);
        $languages = $translationService->getAdminLanguages();
        $translatableFields = $item->getTranslatableFields();

        // Get existing translations organized by field and language
        $translations = [];
        foreach ($translatableFields as $field) {
            $translations[$field] = $item->getFieldTranslations($field);
        }

        // Get translation completion
        $completion = $item->getTranslationCompletion($translatableFields);

        return Inertia::render('Admin/Translations/Edit', [
            'model' => $model,
            'modelClass' => class_basename($modelClass),
            'item' => $item,
            'languages' => $languages,
            'translatableFields' => $translatableFields,
            'translations' => $translations,
            'completion' => $completion,
        ]);
    }

    /**
     * Store new translations for a specific item.
     */
    public function store(Request $request, string $model_type, int $model_id)
    {
        $modelClass = $this->getModelClass($model_type);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $item = $modelClass::findOrFail($model_id);
        $translatableFields = $item->getTranslatableFields();

        $validated = $request->validate([
            'language_id' => 'required|exists:languages,id',
            'translations' => 'required|array',
            'translations.*' => 'nullable|string',
        ]);

        $language = Language::findOrFail($validated['language_id']);
        $userId = Auth::id();

        foreach ($validated['translations'] as $fieldName => $fieldValue) {
            if (in_array($fieldName, $translatableFields) && !empty($fieldValue)) {
                TranslatableContent::updateOrCreate([
                    'translatable_type' => $modelClass,
                    'translatable_id' => $item->id,
                    'language_id' => $language->id,
                    'field_name' => $fieldName,
                ], [
                    'field_value' => $fieldValue,
                    'created_by' => $userId,
                    'updated_by' => $userId,
                ]);
            }
        }

        return redirect()->back()->with('success', 'Translation created successfully.');
    }

    /**
     * Update translations for a specific item.
     */
    public function update(Request $request, string $model, int $id)
    {
        $modelClass = $this->getModelClass($model);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $item = $modelClass::findOrFail($id);
        $translatableFields = $item->getTranslatableFields();

        $validated = $request->validate([
            'translations' => 'required|array',
            'translations.*' => 'array',
            'translations.*.*' => 'nullable|string',
        ]);

        $userId = Auth::id();
        $updatedCount = 0;

        foreach ($validated['translations'] as $field => $fieldTranslations) {
            if (!in_array($field, $translatableFields)) {
                continue;
            }

            foreach ($fieldTranslations as $languageCode => $value) {
                $language = Language::where('code', $languageCode)->first();

                if ($language && !empty($value)) {
                    $item->setTranslation($field, $value, $language, $userId);
                    $updatedCount++;
                }
            }
        }

        return Redirect::back()
                      ->with('success', "Updated {$updatedCount} translations successfully.");
    }

    /**
     * Delete specific translation.
     */
    public function destroyTranslation(TranslatableContent $translation)
    {
        $translation->delete();

        return Redirect::back()
                      ->with('success', 'Translation deleted successfully.');
    }

    /**
     * Delete translations for a specific item and language.
     */
    public function destroy(string $model_type, int $model_id, string $language)
    {
        $modelClass = $this->getModelClass($model_type);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $item = $modelClass::findOrFail($model_id);
        $languageModel = Language::where('code', $language)->firstOrFail();

        $deletedCount = TranslatableContent::where('translatable_type', $modelClass)
                                         ->where('translatable_id', $item->id)
                                         ->where('language_id', $languageModel->id)
                                         ->delete();

        return redirect()->back()->with('success', "Deleted {$deletedCount} translations successfully.");
    }

    /**
     * Bulk update translations.
     */
    public function bulkUpdate(Request $request)
    {
        $validated = $request->validate([
            'updates' => 'required|array',
            'updates.*.id' => 'required|exists:translatable_contents,id',
            'updates.*.field_value' => 'required|string',
        ]);

        $updatedCount = 0;
        $userId = Auth::id();

        foreach ($validated['updates'] as $update) {
            TranslatableContent::where('id', $update['id'])
                             ->update([
                                 'field_value' => $update['field_value'],
                                 'updated_by' => $userId,
                             ]);
            $updatedCount++;
        }

        return response()->json([
            'success' => true,
            'message' => "Updated {$updatedCount} translations successfully.",
        ]);
    }

    /**
     * Copy translations from one language to another.
     */
    public function copyTranslations(Request $request)
    {
        $validated = $request->validate([
            'source_language_id' => 'required|exists:languages,id',
            'target_language_id' => 'required|exists:languages,id|different:source_language_id',
            'model_type' => 'nullable|string',
            'model_id' => 'nullable|integer',
            'fields' => 'nullable|array',
            'overwrite' => 'boolean',
        ]);

        $sourceLanguage = Language::findOrFail($validated['source_language_id']);
        $targetLanguage = Language::findOrFail($validated['target_language_id']);

        $query = TranslatableContent::where('language_id', $sourceLanguage->id);

        if (!empty($validated['model_type'])) {
            $query->where('translatable_type', $validated['model_type']);
        }

        if (!empty($validated['model_id'])) {
            $query->where('translatable_id', $validated['model_id']);
        }

        if (!empty($validated['fields'])) {
            $query->whereIn('field_name', $validated['fields']);
        }

        $sourceTranslations = $query->get();
        $copiedCount = 0;
        $userId = Auth::id();

        foreach ($sourceTranslations as $source) {
            $existing = TranslatableContent::where('translatable_type', $source->translatable_type)
                                         ->where('translatable_id', $source->translatable_id)
                                         ->where('language_id', $targetLanguage->id)
                                         ->where('field_name', $source->field_name)
                                         ->first();

            if (!$existing || $validated['overwrite']) {
                TranslatableContent::updateOrCreate(
                    [
                        'translatable_type' => $source->translatable_type,
                        'translatable_id' => $source->translatable_id,
                        'language_id' => $targetLanguage->id,
                        'field_name' => $source->field_name,
                    ],
                    [
                        'field_value' => $source->field_value,
                        'updated_by' => $userId,
                        'created_by' => $userId,
                    ]
                );
                $copiedCount++;
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Copied {$copiedCount} translations from {$sourceLanguage->name} to {$targetLanguage->name}.",
        ]);
    }

    /**
     * Copy translation for a specific item (alias for copyTranslations).
     */
    public function copyTranslation(Request $request, string $model_type, int $model_id)
    {
        // Add model_type and model_id to the request for the copyTranslations method
        $request->merge([
            'model_type' => $model_type,
            'model_id' => $model_id,
        ]);

        return $this->copyTranslations($request);
    }

    /**
     * Get translation progress for a specific model.
     */
    public function progress(string $model)
    {
        $modelClass = $this->getModelClass($model);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $languages = Language::active()->get();
        $items = $modelClass::all();
        $translatableFields = (new $modelClass)->getTranslatableFields();

        $progress = [];

        foreach ($items as $item) {
            $completion = $item->getTranslationCompletion($translatableFields);
            $progress[] = [
                'id' => $item->id,
                'title' => $item->title ?? $item->name ?? "Item #{$item->id}",
                'completion' => $completion,
                'total_percentage' => collect($completion)->avg('percentage'),
            ];
        }

        return response()->json([
            'model' => $model,
            'languages' => $languages,
            'translatable_fields' => $translatableFields,
            'progress' => $progress,
        ]);
    }

    /**
     * Get translation progress for a specific model.
     */
    public function getProgress(string $model_type)
    {
        return $this->progress($model_type);
    }

    /**
     * Get model class from string.
     */
    private function getModelClass(string $model): ?string
    {
        $models = [
            'posts' => Post::class,
            'pages' => Page::class,
            'categories' => Category::class,
            'tags' => Tag::class,
        ];

        return $models[$model] ?? null;
    }

    /**
     * Display translations for a specific model type.
     */
    public function modelTranslations(Request $request, string $model_type): Response
    {
        $modelClass = $this->getModelClass($model_type);

        if (!$modelClass) {
            abort(404, 'Model not found');
        }

        $languages = Language::active()->get();
        $perPage = $request->get('per_page', 15);
        $search = $request->get('search');

        // Build query with translations
        $query = $modelClass::with(['translations.language']);

        // Add search functionality
        if ($search) {
            $searchable = ['title', 'name', 'slug'];
            $query->where(function ($q) use ($search, $searchable) {
                foreach ($searchable as $field) {
                    $q->orWhere($field, 'like', "%{$search}%");
                }
            });
        }

        $items = $query->paginate($perPage);

        // Get translatable fields for this model
        $translatableFields = (new $modelClass)->getTranslatableFields();

        // Transform items to include translation data in expected format
        $items->getCollection()->transform(function ($item) use ($languages, $translatableFields) {
            $translations = [];
            $translatedCount = 0;
            $totalFields = count($translatableFields) * count($languages);

            foreach ($languages as $language) {
                $translations[$language->code] = [];
                foreach ($translatableFields as $field) {
                    $translation = $item->translations->where('language_id', $language->id)
                                                     ->where('field_name', $field)
                                                     ->first();
                    $translations[$language->code][$field] = $translation ? $translation->field_value : null;

                    if ($translation) {
                        $translatedCount++;
                    }
                }
            }

            $item->translations = $translations;
            $item->completion_percentage = $totalFields > 0 ? ($translatedCount / $totalFields) * 100 : 0;
            $item->translatable_fields = $translatableFields;

            return $item;
        });

        // Calculate overall progress for this model
        $totalItems = $items->total();
        $translatedItems = $modelClass::whereHas('translations')->count();
        $overallProgress = $totalItems > 0 ? ($translatedItems / $totalItems) * 100 : 0;

        // Calculate progress by language
        $progressByLanguage = [];
        foreach ($languages as $language) {
            $langTranslations = TranslatableContent::where('language_id', $language->id)
                                                  ->where('translatable_type', $modelClass)
                                                  ->count();
            $langProgress = $totalItems > 0 ? ($langTranslations / ($totalItems * count($translatableFields))) * 100 : 0;
            $progressByLanguage[$language->code] = round($langProgress, 1);
        }

        $progress = [
            'overall' => round($overallProgress, 1),
            'by_language' => $progressByLanguage,
        ];

        return Inertia::render('Admin/Translations/Model', [
            'model_type' => $model_type,
            'model_name' => ucfirst($model_type),
            'items' => $items,
            'languages' => $languages,
            'translatable_fields' => $translatableFields,
            'progress' => $progress,
        ]);
    }
}
