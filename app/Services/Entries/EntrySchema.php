<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\Entries\Entry;
use Illuminate\Support\Collection;

/**
 * A content type's fields as the shared entries use them: which values are the same in every
 * language (entries.data) and which are translated (entry_localizations.data), the title field,
 * and the validation rules. The content_type_fields rows are the source of truth.
 */
class EntrySchema
{
    /** Field types that hold text a reader sees, so they are translated when the type is. */
    public const TEXT_TYPES = ['text', 'textarea', 'richtext', 'markdown', 'email', 'json'];

    /** Field types that hold a media path or URL. */
    public const MEDIA_TYPES = ['media', 'image', 'gallery'];

    /** @var Collection<int, ContentTypeField>|null */
    private ?Collection $fields = null;

    public function __construct(public readonly ContentType $type) {}

    /**
     * @return Collection<string, ContentTypeField> keyed by field key
     */
    public function fields(): Collection
    {
        return $this->fields ??= $this->type->contentTypeFields()->get()
            ->reject(fn (ContentTypeField $field) => $field->api_id === 'slug')
            ->keyBy('api_id');
    }

    /**
     * Whether this field has a value per language (the content manager's rule).
     */
    public function isTranslatable(ContentTypeField $field): bool
    {
        if (! $this->type->is_translatable || in_array($field->api_id, ['slug', 'featured_image', 'featuredimage'], true)) {
            return false;
        }

        return (bool) $field->is_translatable || in_array($field->type, self::TEXT_TYPES, true);
    }

    /** The field whose value is the entry's title in each language. */
    public function titleKey(): ?string
    {
        if ($this->fields()->has('title')) {
            return 'title';
        }

        return $this->fields()->first(fn (ContentTypeField $field) => $field->type === 'text')?->api_id;
    }

    /**
     * Split submitted field values into the shared ones and the ones for this language.
     *
     * @param  array<string, mixed>  $values
     * @return array{shared: array<string, mixed>, localized: array<string, mixed>}
     */
    public function split(array $values): array
    {
        $shared = [];
        $localized = [];
        foreach ($this->fields() as $key => $field) {
            if (! array_key_exists($key, $values)) {
                continue;
            }
            $value = $this->cast($field, $values[$key]);
            if ($this->isTranslatable($field)) {
                $localized[$key] = $value;
            } else {
                $shared[$key] = $value;
            }
        }

        return ['shared' => $shared, 'localized' => $localized];
    }

    /**
     * Validation rules for `fields.*` (the field schema's own rules). Required fields are required
     * in the base language only; uniqueness is checked against other entries of the type.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(?Entry $entry, bool $isBaseLocale): array
    {
        $rules = [];
        foreach ($this->fields() as $key => $field) {
            $fieldRules = array_values(array_filter(
                $field->getValidationRules(),
                fn ($rule) => ! (is_string($rule) && str_starts_with($rule, 'unique:'))
            ));

            if (! $isBaseLocale) {
                if (! $this->isTranslatable($field)) {
                    continue; // shared values are edited in the base language
                }
                $fieldRules = array_map(fn ($rule) => $rule === 'required' ? 'nullable' : $rule, $fieldRules);
            }

            if ($field->is_unique) {
                $fieldRules[] = $this->uniqueRule($field, $entry);
            }

            $rules["fields.{$key}"] = $fieldRules;
        }

        return $rules;
    }

    /**
     * Plain text of the title and text fields, for search.
     *
     * @param  array<string, mixed>  $localized
     */
    public function searchText(?string $title, array $localized): string
    {
        $parts = [$title];
        foreach ($localized as $key => $value) {
            $field = $this->fields()->get($key);
            if ($field && in_array($field->type, ['text', 'textarea', 'richtext', 'markdown'], true) && is_string($value)) {
                $parts[] = $value;
            }
        }

        $text = html_entity_decode(strip_tags(implode("\n", array_filter($parts))), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    private function cast(ContentTypeField $field, mixed $value): mixed
    {
        if ($value === '' && ! in_array($field->type, self::TEXT_TYPES, true)) {
            return null;
        }

        return match ($field->type) {
            'number', 'integer' => $value === null ? null : (int) $value,
            'decimal', 'float' => $value === null ? null : (float) $value,
            'boolean' => (bool) $value,
            'json' => is_string($value) && $value !== '' ? (json_decode($value, true) ?? $value) : $value,
            default => $value,
        };
    }

    private function uniqueRule(ContentTypeField $field, ?Entry $entry): \Closure
    {
        $translatable = $this->isTranslatable($field);

        return function (string $attribute, mixed $value, \Closure $fail) use ($field, $entry, $translatable) {
            if ($value === null || $value === '') {
                return;
            }

            $taken = $translatable
                ? \App\Models\Entries\EntryLocalization::query()->where('content_type_id', $this->type->id)
                    ->where("data->{$field->api_id}", $value)
                    ->when($entry, fn ($query) => $query->where('entry_id', '!=', $entry->id))->exists()
                : Entry::withTrashed()->where('content_type_id', $this->type->id)
                    ->where("data->{$field->api_id}", $value)
                    ->when($entry, fn ($query) => $query->whereKeyNot($entry->id))->exists();

            if ($taken) {
                $fail(__('validation.unique', ['attribute' => $field->name]));
            }
        };
    }
}
