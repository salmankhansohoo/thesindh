<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Models\Entries\Term;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Creating, changing, copying and deleting shared entries (3.2.1). Every save validates against the
 * type's field schema, splits values into shared and per-language ones, writes a revision and
 * refreshes where media is used, all in one transaction. Who may do what is checked by the caller
 * (ContentEntryPolicy); $mayPublish says whether the caller may publish or schedule.
 *
 * Input: fields {key: value}, slug, seo {meta_title, meta_description, meta_keywords}, status,
 * published_at, categories [term ids], tags [term ids], is_featured, comments_enabled, note, and
 * translations {locale: {fields, slug, seo}} for other languages saved in the same revision.
 */
class EntryService
{
    public function __construct(
        private Locales $locales,
        private PublishingService $publishing,
        private RevisionService $revisions,
        private LocalizationService $localizations,
        private MediaUsageService $mediaUsages,
    ) {}

    /**
     * @param  array<string, mixed>  $input
     */
    public function create(ContentType $type, array $input, User $actor, bool $mayPublish = false): Entry
    {
        $schema = new EntrySchema($type);
        $input = $this->validate($schema, $input, null, true);
        $values = $schema->split($input['fields'] ?? []);

        return DB::transaction(function () use ($type, $schema, $input, $values, $actor, $mayPublish) {
            $entry = Entry::create([
                'content_type_id' => $type->id,
                'status' => 'draft',
                'author_id' => $actor->id,
                'data' => $values['shared'],
                'is_featured' => (bool) ($input['is_featured'] ?? false),
                'comments_enabled' => $input['comments_enabled'] ?? null,
                'created_by' => $actor->id,
                'updated_by' => $actor->id,
            ]);

            $this->localizations->save($entry, $this->locales->base(), [
                'slug' => $input['slug'] ?? null,
                'data' => $values['localized'],
                'seo' => $input['seo'] ?? [],
            ], $schema, $actor->id);
            $this->syncTerms($entry, $input);
            $this->saveTranslations($entry, $schema, $input['translations'] ?? [], $actor);

            $this->applyStatus($entry, $input, $actor, $mayPublish);

            return $this->finish($entry, $schema, $actor, $input['note'] ?? null);
        });
    }

    /**
     * Save one language of an entry. In the base language every field may change; in another
     * language only translated fields, the title, slug and SEO.
     *
     * @param  array<string, mixed>  $input
     */
    public function update(Entry $entry, array $input, User $actor, ?string $locale = null, bool $mayPublish = false): Entry
    {
        $schema = new EntrySchema($entry->contentType);
        $locale ??= $this->locales->base();
        $isBase = $locale === $this->locales->base();
        $input = $this->validate($schema, $input, $entry, $isBase);
        $values = $schema->split($input['fields'] ?? []);

        return DB::transaction(function () use ($entry, $schema, $input, $values, $actor, $locale, $isBase, $mayPublish) {
            if ($isBase) {
                $entry->fill(array_filter([
                    'data' => array_merge($entry->data ?? [], $values['shared']),
                    'is_featured' => array_key_exists('is_featured', $input) ? (bool) $input['is_featured'] : null,
                ], fn ($value) => $value !== null));
                if (array_key_exists('comments_enabled', $input)) {
                    $entry->comments_enabled = $input['comments_enabled'];
                }
                $this->syncTerms($entry, $input);
            }
            $entry->updated_by = $actor->id;
            $entry->save();

            $this->localizations->save($entry, $locale, array_filter([
                'slug' => $input['slug'] ?? null,
                'data' => $values['localized'],
                'seo' => $input['seo'] ?? null,
            ], fn ($value) => $value !== null), $schema, $actor->id);

            if ($isBase) {
                $this->saveTranslations($entry, $schema, $input['translations'] ?? [], $actor);
                $this->applyStatus($entry, $input, $actor, $mayPublish);
            }

            return $this->finish($entry, $schema, $actor, $input['note'] ?? null);
        });
    }

    /**
     * A draft copy with every language, categories and tags; titles marked as a copy.
     */
    public function duplicate(Entry $source, User $actor): Entry
    {
        $schema = new EntrySchema($source->contentType);
        $source->loadMissing(['localizations', 'terms']);

        return DB::transaction(function () use ($source, $schema, $actor) {
            $copy = Entry::create([
                'content_type_id' => $source->content_type_id,
                'status' => 'draft',
                'author_id' => $actor->id,
                'data' => $source->data,
                'comments_enabled' => $source->comments_enabled,
                'created_by' => $actor->id,
                'updated_by' => $actor->id,
            ]);

            $titleKey = $schema->titleKey();
            foreach ($source->localizations as $localization) {
                $title = $localization->title ? __('admin.entries.copy_title', ['title' => $localization->title]) : null;
                $data = $localization->data ?? [];
                if ($titleKey && $title && array_key_exists($titleKey, $data)) {
                    $data[$titleKey] = $title;
                }
                $this->localizations->save($copy, $localization->locale, [
                    'title' => $title,
                    'slug' => $localization->slug ? $localization->slug.'-copy' : null,
                    'data' => $data,
                    'seo' => $localization->seo ?? [],
                ], $schema, $actor->id);
            }
            $copy->terms()->sync($source->terms->mapWithKeys(fn (Term $term) => [$term->id => ['order' => $term->pivot->order]])->all());

            return $this->finish($copy, $schema, $actor, __('admin.entries.copied_from', ['id' => $source->id]));
        });
    }

    public function delete(Entry $entry, User $actor): void
    {
        $entry->forceFill(['updated_by' => $actor->id])->save();
        $entry->delete();
    }

    public function restore(Entry $entry, User $actor): void
    {
        $entry->restore();
        $entry->forceFill(['updated_by' => $actor->id])->save();
    }

    /**
     * Delete for good: localisations, revisions, terms and workflow rows go with it.
     */
    public function forceDelete(Entry $entry): void
    {
        DB::transaction(function () use ($entry) {
            $this->mediaUsages->forget($entry);
            $entry->forceFill(['current_revision_id' => null])->saveQuietly();
            $entry->forceDelete();
        });
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function validate(EntrySchema $schema, array $input, ?Entry $entry, bool $isBase): array
    {
        $termRule = fn (string $kind) => Rule::exists('terms', 'id')->where('kind', $kind)->whereNull('deleted_at')
            ->where(fn ($query) => $query->whereNull('content_type_id')->orWhere('content_type_id', $schema->type->id));

        return Validator::make($input, [
            'fields' => ['sometimes', 'array'],
            ...$schema->rules($entry, $isBase),
            'slug' => ['nullable', 'string', 'max:200'],
            'seo' => ['nullable', 'array'],
            'seo.meta_title' => ['nullable', 'string', 'max:255'],
            'seo.meta_description' => ['nullable', 'string', 'max:500'],
            'seo.meta_keywords' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', Rule::in(Entry::STATUSES)],
            'published_at' => ['nullable', 'date'],
            'categories' => ['nullable', 'array'],
            'categories.*' => ['integer', $termRule('category')],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['integer', $termRule('tag')],
            'is_featured' => ['nullable', 'boolean'],
            'comments_enabled' => ['nullable', 'boolean'],
            'note' => ['nullable', 'string', 'max:500'],
            'translations' => ['nullable', 'array'],
            ...$this->translationRules($schema, $entry, $input['translations'] ?? null),
        ])->validate();
    }

    /**
     * Rules for translations.{locale}.fields.*: the translated fields only, none required.
     *
     * @return array<string, mixed>
     */
    private function translationRules(EntrySchema $schema, ?Entry $entry, mixed $translations): array
    {
        if (! is_array($translations)) {
            return [];
        }

        $rules = [];
        foreach (array_keys($translations) as $locale) {
            if ($locale === $this->locales->base()) {
                continue;
            }
            $rules["translations.{$locale}"] = ['array'];
            $rules["translations.{$locale}.slug"] = ['nullable', 'string', 'max:200'];
            $rules["translations.{$locale}.seo"] = ['nullable', 'array'];
            foreach ($schema->rules($entry, false) as $key => $fieldRules) {
                $rules["translations.{$locale}.{$key}"] = $fieldRules;
            }
        }

        return $rules;
    }

    /**
     * @param  array<string, array<string, mixed>>  $translations
     */
    private function saveTranslations(Entry $entry, EntrySchema $schema, array $translations, User $actor): void
    {
        foreach ($translations as $locale => $values) {
            if ($locale === $this->locales->base() || ! is_array($values)) {
                continue;
            }
            $localized = $schema->split($values['fields'] ?? [])['localized'];
            if ($localized === [] && blank($values['slug'] ?? null) && empty($values['seo'])) {
                continue;
            }
            $this->localizations->save($entry, $locale, array_filter([
                'slug' => $values['slug'] ?? null,
                'data' => $localized,
                'seo' => $values['seo'] ?? null,
            ], fn ($value) => $value !== null), $schema, $actor->id);
        }
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private function syncTerms(Entry $entry, array $input): void
    {
        if (! array_key_exists('categories', $input) && ! array_key_exists('tags', $input)) {
            return;
        }

        $current = $entry->terms()->get(['terms.id', 'terms.kind'])->groupBy('kind');
        $ids = [];
        foreach (['category' => 'categories', 'tag' => 'tags'] as $kind => $key) {
            $chosen = array_key_exists($key, $input) ? ($input[$key] ?? []) : ($current->get($kind)?->pluck('id')->all() ?? []);
            foreach (array_values(array_unique(array_map('intval', $chosen))) as $order => $id) {
                $ids[$id] = ['order' => $order];
            }
        }
        $entry->terms()->sync($ids);
    }

    /**
     * Move to the requested status. Without publishing rights, publish and schedule become
     * "submitted for review" instead.
     *
     * @param  array<string, mixed>  $input
     */
    private function applyStatus(Entry $entry, array $input, User $actor, bool $mayPublish): void
    {
        $status = $input['status'] ?? null;
        $date = $mayPublish ? ($input['published_at'] ?? null) : null;

        if (! $mayPublish && in_array($status, ['published', 'scheduled', 'approved'], true)) {
            // Editing a live entry keeps it live; otherwise it goes to review.
            $status = in_array($entry->status, ['published', 'scheduled'], true) ? null : 'submitted';
        }
        if ($status === null && $date === null) {
            return;
        }

        $this->publishing->transition($entry, $status ?? $entry->status, $actor->id, null, $date);
    }

    private function finish(Entry $entry, EntrySchema $schema, User $actor, ?string $note): Entry
    {
        $entry->unsetRelation('localizations');
        $this->revisions->snapshot($entry, $actor->id, $note);
        $this->mediaUsages->sync($entry, $schema);

        return $entry->fresh(['localizations', 'terms']);
    }
}
