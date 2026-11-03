<?php

namespace App\Services\Entries;

use App\Models\Entries\Entry;
use App\Models\Media;
use App\Models\MediaUsage;
use Illuminate\Support\Str;

/**
 * Keeps media_usages in step with an entry's fields (M-14): media, image and gallery fields, and
 * images inside rich text, in every language. The media library uses it for "used in" and to
 * warn before deleting a file that is in use.
 */
class MediaUsageService
{
    public function sync(Entry $entry, EntrySchema $schema): void
    {
        $entry->loadMissing('localizations');

        $found = []; // "media_id|field|locale"
        $collect = function (array $values, ?string $locale) use ($schema, &$found) {
            foreach ($values as $key => $value) {
                $field = $schema->fields()->get($key);
                if (! $field) {
                    continue;
                }
                $candidates = in_array($field->type, EntrySchema::MEDIA_TYPES, true)
                    ? $this->strings($value)
                    : (in_array($field->type, ['richtext', 'markdown'], true) && is_string($value) ? $this->embedded($value) : []);

                foreach ($this->mediaIds($candidates) as $mediaId) {
                    $found["{$mediaId}|{$key}|{$locale}"] = ['media_id' => $mediaId, 'field_key' => $key, 'locale' => $locale];
                }
            }
        };

        $collect($entry->data ?? [], null);
        foreach ($entry->localizations as $localization) {
            $collect($localization->data ?? [], $localization->locale);
        }

        $existing = MediaUsage::where('usable_type', Entry::class)->where('usable_id', $entry->id)->get();
        foreach ($existing as $usage) {
            if (! isset($found["{$usage->media_id}|{$usage->field_key}|{$usage->locale}"])) {
                $usage->delete();
            } else {
                unset($found["{$usage->media_id}|{$usage->field_key}|{$usage->locale}"]);
            }
        }
        foreach ($found as $usage) {
            MediaUsage::create(['usable_type' => Entry::class, 'usable_id' => $entry->id, ...$usage]);
        }
    }

    public function forget(Entry $entry): void
    {
        MediaUsage::where('usable_type', Entry::class)->where('usable_id', $entry->id)->delete();
    }

    /**
     * @return list<string>
     */
    private function strings(mixed $value): array
    {
        if (is_string($value)) {
            return [$value];
        }
        if (is_array($value)) {
            return collect($value)->flatten()->filter(fn ($item) => is_string($item))->values()->all();
        }

        return [];
    }

    /**
     * @return list<string>
     */
    private function embedded(string $html): array
    {
        preg_match_all('/(?:src|href)\s*=\s*["\']([^"\']+)["\']/i', $html, $matches);

        return $matches[1] ?? [];
    }

    /**
     * Media ids for paths or URLs (plain, /storage/, signed /media/ links).
     *
     * @param  list<string>  $candidates
     * @return list<int>
     */
    private function mediaIds(array $candidates): array
    {
        $paths = [];
        foreach ($candidates as $candidate) {
            $path = ltrim((string) (parse_url($candidate, PHP_URL_PATH) ?? $candidate), '/');
            if ($path === '') {
                continue;
            }
            $paths[] = $path;
            $paths[] = Str::after($path, 'storage/');
            $paths[] = 'media/'.Str::after($path, 'media/');
        }

        return $paths === [] ? [] : Media::whereIn('path', array_unique($paths))->pluck('id')->map(fn ($id) => (int) $id)->all();
    }
}
