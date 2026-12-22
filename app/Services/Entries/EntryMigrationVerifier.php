<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Services\Content\RichText;
use App\Services\PublicEntryVisibility;
use App\Services\SeoService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Checks the copy made by cms:migrate-entries (3.3.2): counts per type and public visibility match,
 * a sample of entries match field by field, and every old public URL has a new one (the 301 map).
 */
class EntryMigrationVerifier
{
    public function __construct(
        private Locales $locales,
        private PublicEntryVisibility $visibility,
        private SeoService $seo,
        private EntryUrls $urls,
    ) {}

    /**
     * @return array{types: list<array<string, mixed>>, differences: list<string>, url_map: list<array{type: string, legacy_id: int, entry_id: int, old_url: string, new_url: string|null}>}
     */
    public function run(int $sample = 20): array
    {
        $report = ['types' => [], 'differences' => [], 'url_map' => []];

        foreach (ContentType::withTrashed()->orderBy('id')->get() as $type) {
            if (! $type->table_name || ! Schema::hasTable($type->table_name)) {
                continue;
            }
            $table = $type->table_name;
            $row = [
                'type' => $type->api_id,
                'old_rows' => DB::table($table)->count(),
                'new_entries' => Entry::withTrashed()->where('content_type_id', $type->id)->count(),
                'old_public' => $this->visibility->apply(DB::table($table), $table)->count(),
                'new_public' => Entry::where('content_type_id', $type->id)->publiclyVisible()->count(),
            ];
            $row['ok'] = $row['old_rows'] === $row['new_entries'] && $row['old_public'] === $row['new_public'];
            if (! $row['ok']) {
                $report['differences'][] = "{$type->api_id}: counts differ (rows {$row['old_rows']} → {$row['new_entries']}, public {$row['old_public']} → {$row['new_public']}).";
            }
            $report['types'][] = $row;

            $this->compareSample($type, $sample, $report['differences']);
            $this->mapUrls($type, $report['url_map']);
        }

        return $report;
    }

    /**
     * @param  list<string>  $differences
     */
    private function compareSample(ContentType $type, int $sample, array &$differences): void
    {
        $schema = new EntrySchema($type);
        $base = $this->locales->base();
        $rows = DB::table($type->table_name)->inRandomOrder()->limit($sample)->get();

        foreach ($rows as $old) {
            $entry = Entry::withTrashed()->with('localizations')->where('content_type_id', $type->id)->where('legacy_id', $old->id)->first();
            if (! $entry) {
                $differences[] = "{$type->api_id} #{$old->id}: not copied.";

                continue;
            }
            $localized = $entry->localization($base)?->data ?? [];
            foreach ($schema->fields() as $key => $field) {
                if (! property_exists($old, $key)) {
                    continue;
                }
                $new = $schema->isTranslatable($field) ? ($localized[$key] ?? null) : ($entry->data[$key] ?? null);
                $was = $old->{$key};
                if (is_string($was) && in_array($field->type, ['json', 'gallery'], true)) {
                    $was = json_decode($was, true) ?? $was;
                }
                if (in_array($field->type, RichText::FIELD_TYPES, true)) {
                    $was = RichText::clean($was); // rich text is cleaned as it is copied
                }
                if ($this->normalise($was) !== $this->normalise($new)) {
                    $differences[] = "{$type->api_id} #{$old->id} field {$key}: ".json_encode($was, JSON_UNESCAPED_UNICODE).' → '.json_encode($new, JSON_UNESCAPED_UNICODE);
                }
            }
            if (($old->slug ?? null) && $entry->localization($base)?->slug !== $old->slug) {
                $differences[] = "{$type->api_id} #{$old->id}: slug {$old->slug} → {$entry->localization($base)?->slug}.";
            }
        }
    }

    /**
     * @param  list<array<string, mixed>>  $map
     */
    private function mapUrls(ContentType $type, array &$map): void
    {
        $table = $type->table_name;
        $this->visibility->apply(DB::table($table), $table)->orderBy("{$table}.id")->chunk(500, function ($rows) use ($type, &$map) {
            $entries = Entry::with(['localizations', 'contentType'])->where('content_type_id', $type->id)->whereIn('legacy_id', $rows->pluck('id'))->get()->keyBy('legacy_id');
            foreach ($rows as $old) {
                $entry = $entries->get($old->id);
                $map[] = [
                    'type' => $type->api_id,
                    'legacy_id' => (int) $old->id,
                    'entry_id' => $entry?->id,
                    'old_url' => $this->seo->publicEntryUrl($type, $old),
                    'new_url' => $entry ? $this->urls->for($entry) : null,
                ];
            }
        });
    }

    private function normalise(mixed $value): mixed
    {
        if ($value === '' || $value === null) {
            return null;
        }
        if (is_bool($value)) {
            return $value ? 1 : 0;
        }
        if (is_numeric($value)) {
            return $value + 0;
        }

        return is_array($value) ? json_encode($value) : (string) $value;
    }
}
