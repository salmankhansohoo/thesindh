<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\Language;
use App\Models\Media;
use App\Models\TranslatableContent;

class ContentManagerFrontendPresenter
{
    public function __construct(
        protected TranslationService $translationService,
    ) {}

    /**
     * @param  object|array<string, mixed>  $entry
     * @return array<string, mixed>
     */
    public function presentEntry(ContentType $contentType, object|array $entry): array
    {
        $row = is_array($entry) ? $entry : json_decode(json_encode($entry), true);
        if (! is_array($row)) {
            $row = [];
        }

        $display = $this->buildMergedFieldMap($contentType, $row);
        $display = $this->signMediaUrlsInStructure($display);

        return array_merge($row, ['data' => $display]);
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    public function buildMergedFieldMap(ContentType $contentType, array $row): array
    {
        $fields = $contentType->contentTypeFields()->get()->keyBy('api_id');
        $fieldIds = $fields->keys()->all();

        $fromColumns = [];
        foreach ($fieldIds as $fid) {
            if (array_key_exists($fid, $row) && $row[$fid] !== null) {
                $fromColumns[$fid] = $row[$fid];
            }
        }

        if (! empty($row['data']) && (is_string($row['data']) || is_array($row['data']))) {
            $decoded = is_string($row['data']) ? json_decode($row['data'], true) : $row['data'];
            if (is_array($decoded)) {
                $fromColumns = array_merge($decoded, $fromColumns);
            }
        }

        if (! $contentType->is_translatable || empty($row['id'])) {
            return $fromColumns;
        }

        $translationRows = TranslatableContent::query()
            ->where('translatable_type', $contentType->table_name)
            ->where('translatable_id', (int) $row['id'])
            ->get(['language_id', 'field_name', 'field_value']);

        if ($translationRows->isEmpty()) {
            return $fromColumns;
        }

        $langIds = $translationRows->pluck('language_id')->unique()->filter()->all();
        $languagesById = Language::withoutGlobalScopes()->whereIn('id', $langIds)->get()->keyBy('id');

        $byLang = [];
        foreach ($translationRows as $tr) {
            $lang = $languagesById->get($tr->language_id);
            if (! $lang) {
                continue;
            }
            $byLang[$lang->code][$tr->field_name] = $tr->field_value;
        }

        $defaultCode = $this->resolveDefaultFrontendLanguageCode();
        $currentLang = $this->translationService->getCurrentLanguage();
        $currentCode = $currentLang?->code ?? $defaultCode;

        $merged = $fromColumns;

        if ($currentCode !== $defaultCode && isset($byLang[$currentCode])) {
            foreach ($byLang[$currentCode] as $fieldName => $value) {
                $field = $fields->get($fieldName);
                if ($field && $this->fieldAcceptsLocaleOverride($field, $contentType)) {
                    $merged[$fieldName] = $value;
                }
            }
        }

        $langCodes = array_keys($byLang);
        sort($langCodes);

        foreach ($fieldIds as $fid) {
            $field = $fields->get($fid);
            if (! $field || ! $this->fieldAcceptsLocaleOverride($field, $contentType)) {
                continue;
            }
            if (! $this->isEmptyFieldValue($merged[$fid] ?? null)) {
                continue;
            }
            foreach ($langCodes as $lc) {
                $cand = $byLang[$lc][$fid] ?? null;
                if (! $this->isEmptyFieldValue($cand)) {
                    $merged[$fid] = $cand;
                    break;
                }
            }
        }

        return $merged;
    }

    protected function resolveDefaultFrontendLanguageCode(): string
    {
        $lang = Language::query()
            ->where('is_frontend_default', true)
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->first();

        if ($lang) {
            return $lang->code;
        }

        $lang = Language::query()
            ->where('is_default', true)
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->first();

        if ($lang) {
            return $lang->code;
        }

        $lang = Language::query()
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->orderBy('sort_order')
            ->first();

        return $lang?->code ?? 'en';
    }

    protected function fieldAcceptsLocaleOverride(ContentTypeField $field, ContentType $contentType): bool
    {
        if (! $contentType->is_translatable) {
            return false;
        }
        if ($field->api_id === 'slug') {
            return false;
        }
        if (in_array($field->api_id, ['featured_image', 'featuredimage'], true)) {
            return false;
        }
        if ($field->is_translatable) {
            return true;
        }

        return in_array($field->type, ['text', 'textarea', 'richtext', 'email', 'json'], true);
    }

    protected function isEmptyFieldValue(mixed $v): bool
    {
        if ($v === null) {
            return true;
        }
        if (is_string($v)) {
            return trim($v) === '';
        }

        return false;
    }

    /**
     * @param  mixed  $value
     * @return mixed
     */
    protected function signMediaUrlsInStructure(mixed $value): mixed
    {
        if (is_string($value)) {
            // A field that is one media URL is re-signed; text such as an article body only has its embedded media URLs re-signed.
            return Media::isOwnMediaUrl($value)
                ? Media::ensureSignedMediaUrl($value)
                : Media::signMediaUrlsInText($value);
        }

        if (! is_array($value)) {
            return $value;
        }

        foreach ($value as $key => $item) {
            $value[$key] = $this->signMediaUrlsInStructure($item);
        }

        return $value;
    }
}
