<?php

namespace App\Services\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\EntryLocalization;
use App\Models\Entries\EntryTransition;
use Illuminate\Validation\ValidationException;
use Normalizer;

/**
 * An entry in one language (SEO-02): its own slug, title, translated fields, SEO and status. Slugs
 * keep Sindhi, Urdu and Arabic letters (Unicode URLs are valid and readable) and are unique per
 * content type and language.
 */
class LocalizationService
{
    public function __construct(private Locales $locales) {}

    /**
     * Create or update one language of an entry.
     *
     * @param  array{title?: string|null, slug?: string|null, data?: array<string, mixed>, seo?: array<string, mixed>, is_machine_translated?: bool}  $values
     */
    public function save(Entry $entry, string $locale, array $values, EntrySchema $schema, ?int $actorId): EntryLocalization
    {
        if (! $this->locales->isActive($locale)) {
            throw ValidationException::withMessages(['locale' => __('admin.entries.unknown_locale', ['locale' => $locale])]);
        }

        $localization = $entry->localizations()->firstOrNew(['locale' => $locale]);
        $data = array_merge($localization->data ?? [], $values['data'] ?? []);
        $titleKey = $schema->titleKey();
        $title = array_key_exists('title', $values) ? $values['title'] : ($titleKey ? ($data[$titleKey] ?? $localization->title) : $localization->title);
        $title = $title === null ? null : $this->normalize((string) $title);

        $slug = array_key_exists('slug', $values) && filled($values['slug']) ? $this->slugify((string) $values['slug']) : $localization->slug;
        if (blank($slug) && filled($title)) {
            $slug = $this->slugify($title);
        }

        $localization->fill([
            'content_type_id' => $entry->content_type_id,
            'title' => $title,
            'slug' => blank($slug) ? null : $this->uniqueSlug($entry, $locale, $slug),
            'data' => $data,
            'seo' => array_merge($localization->seo ?? [], $values['seo'] ?? []),
            'search_text' => $schema->searchText($title, $data),
            'is_machine_translated' => $values['is_machine_translated'] ?? $localization->is_machine_translated ?? false,
        ]);
        if ($locale !== $this->locales->base() && $localization->isDirty('data') && ! ($values['is_machine_translated'] ?? false)) {
            $localization->translated_by = $actorId;
        }
        $localization->save();

        return $localization;
    }

    /**
     * Review status of one language (draft, in_review, approved, published), logged like entry statuses.
     */
    public function setStatus(EntryLocalization $localization, string $status, ?int $actorId, ?string $comment = null): EntryLocalization
    {
        if (! in_array($status, EntryLocalization::STATUSES, true)) {
            throw ValidationException::withMessages(['status' => __('admin.entries.invalid_status')]);
        }

        $from = $localization->status;
        $localization->forceFill([
            'status' => $status,
            'reviewed_by' => in_array($status, ['approved', 'published'], true) ? $actorId : $localization->reviewed_by,
            'published_at' => $status === 'published' ? ($localization->published_at ?? now()) : $localization->published_at,
        ])->save();

        EntryTransition::create(['entry_id' => $localization->entry_id, 'locale' => $localization->locale, 'from_status' => $from, 'to_status' => $status, 'actor_id' => $actorId, 'comment' => $comment]);

        return $localization;
    }

    /**
     * Lower-case, NFC-normalised, letters and digits of any script joined by hyphens.
     */
    public function slugify(string $text): string
    {
        $text = mb_strtolower($this->normalize($text), 'UTF-8');
        $text = (string) preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '-', $text);

        return mb_substr(trim($text, '-'), 0, 200);
    }

    private function uniqueSlug(Entry $entry, string $locale, string $slug): string
    {
        $taken = fn (string $candidate) => EntryLocalization::where('content_type_id', $entry->content_type_id)
            ->where('locale', $locale)->where('slug', $candidate)->where('entry_id', '!=', $entry->id)->exists();

        $candidate = $slug;
        for ($n = 2; $taken($candidate); $n++) {
            $candidate = "{$slug}-{$n}";
        }

        return $candidate;
    }

    private function normalize(string $text): string
    {
        return class_exists(Normalizer::class) ? (Normalizer::normalize($text, Normalizer::FORM_C) ?: $text) : $text;
    }
}
