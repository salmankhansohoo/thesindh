<?php

namespace App\Traits;

use App\Models\Language;
use App\Models\TranslatableContent;
use Illuminate\Database\Eloquent\Relations\MorphMany;

trait Translatable
{
    /**
     * Get all translations for this model
     */
    public function translations(): MorphMany
    {
        return $this->morphMany(TranslatableContent::class, 'translatable');
    }

    /**
     * Get translation for a specific field and language
     */
    public function getTranslation(string $field, $language = null): ?string
    {
        $languageId = $this->resolveLanguageId($language);
        
        if (!$languageId) {
            return $this->getAttribute($field);
        }

        $translation = $this->translations()
                          ->where('language_id', $languageId)
                          ->where('field_name', $field)
                          ->first();

        return $translation?->field_value ?? $this->getAttribute($field);
    }

    /**
     * Set translation for a specific field and language
     */
    public function setTranslation(string $field, string $value, $language, $userId = null): TranslatableContent
    {
        $languageId = $this->resolveLanguageId($language);

        return TranslatableContent::setTranslation(
            $this,
            $languageId,
            $field,
            $value,
            $userId
        );
    }

    /**
     * Get all translations for a specific field
     */
    public function getFieldTranslations(string $field): array
    {
        $translations = $this->translations()
                           ->where('field_name', $field)
                           ->with('language')
                           ->get();

        $result = [];
        foreach ($translations as $translation) {
            $result[$translation->language->code] = [
                'value' => $translation->field_value,
                'language' => $translation->language,
                'updated_at' => $translation->updated_at,
            ];
        }

        return $result;
    }

    /**
     * Get translations for multiple fields
     */
    public function getTranslations(?array $fields = null): array
    {
        $query = $this->translations()->with('language');
        
        if ($fields) {
            $query->whereIn('field_name', $fields);
        }

        $translations = $query->get()->groupBy('field_name');
        
        $result = [];
        foreach ($translations as $field => $fieldTranslations) {
            $result[$field] = [];
            foreach ($fieldTranslations as $translation) {
                $result[$field][$translation->language->code] = [
                    'value' => $translation->field_value,
                    'language' => $translation->language,
                    'updated_at' => $translation->updated_at,
                ];
            }
        }

        return $result;
    }

    /**
     * Set multiple translations at once
     */
    public function setTranslations(array $translations, $userId = null): array
    {
        $results = [];
        
        foreach ($translations as $field => $fieldTranslations) {
            foreach ($fieldTranslations as $languageCode => $value) {
                $language = Language::where('code', $languageCode)->first();
                if ($language) {
                    $results[$field][$languageCode] = $this->setTranslation(
                        $field,
                        $value,
                        $language,
                        $userId
                    );
                }
            }
        }

        return $results;
    }

    /**
     * Check if field has translation in specific language
     */
    public function hasTranslation(string $field, $language): bool
    {
        $languageId = $this->resolveLanguageId($language);
        
        return $this->translations()
                   ->where('language_id', $languageId)
                   ->where('field_name', $field)
                   ->exists();
    }

    /**
     * Get available languages for this model
     */
    public function getAvailableLanguages(?string $field = null): array
    {
        $query = $this->translations()
                     ->select('language_id')
                     ->distinct()
                     ->with('language');

        if ($field) {
            $query->where('field_name', $field);
        }

        return $query->get()
                    ->pluck('language')
                    ->toArray();
    }

    /**
     * Get missing translations for a specific field
     */
    public function getMissingTranslations(string $field): array
    {
        $allLanguages = Language::active()->get();
        $translatedLanguages = $this->translations()
                                  ->where('field_name', $field)
                                  ->pluck('language_id')
                                  ->toArray();

        return $allLanguages->whereNotIn('id', $translatedLanguages)->toArray();
    }

    /**
     * Get translation completion percentage
     */
    public function getTranslationCompletion(array $fields): array
    {
        $activeLanguages = Language::active()->get();
        $totalLanguages = $activeLanguages->count();
        
        if ($totalLanguages === 0) {
            return [];
        }

        $completion = [];
        
        foreach ($activeLanguages as $language) {
            $translatedFields = $this->translations()
                                   ->where('language_id', $language->id)
                                   ->whereIn('field_name', $fields)
                                   ->whereNotNull('field_value')
                                   ->where('field_value', '!=', '')
                                   ->distinct('field_name')
                                   ->count();

            $completion[$language->code] = [
                'language' => $language,
                'translated_fields' => $translatedFields,
                'total_fields' => count($fields),
                'percentage' => round(($translatedFields / count($fields)) * 100, 2),
            ];
        }

        return $completion;
    }

    /**
     * Delete all translations for this model
     */
    public function deleteTranslations(): int
    {
        return $this->translations()->delete();
    }

    /**
     * Delete translations for specific field
     */
    public function deleteFieldTranslations(string $field): int
    {
        return $this->translations()
                   ->where('field_name', $field)
                   ->delete();
    }

    /**
     * Resolve language ID from various input types
     */
    protected function resolveLanguageId($language): ?int
    {
        if (is_null($language)) {
            // Get default language
            $defaultLanguage = Language::default()->first();
            return $defaultLanguage?->id;
        }

        if (is_int($language)) {
            return $language;
        }

        if (is_string($language)) {
            // Assume it's a language code
            $lang = Language::where('code', $language)->first();
            return $lang?->id;
        }

        if ($language instanceof Language) {
            return $language->id;
        }

        return null;
    }

    /**
     * Get translatable fields for this model
     */
    public function getTranslatableFields(): array
    {
        return property_exists($this, 'translatable') ? $this->translatable : [];
    }

    /**
     * Check if a field is translatable
     */
    public function isTranslatableField(string $field): bool
    {
        return in_array($field, $this->getTranslatableFields());
    }
}
