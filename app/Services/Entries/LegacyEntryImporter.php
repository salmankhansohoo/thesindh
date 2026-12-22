<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Models\Entries\EntryLocalization;
use App\Models\Entries\Term;
use App\Services\Content\RichText;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Copies the old storage into the shared entries (3.3.1): each content_* row with its
 * translations, categories, tags and comment links, plus categories and tags as terms. Old tables
 * are only read. Running it again skips what was already copied (keyed on legacy_id), and a dry run
 * does everything inside a transaction that is rolled back, so its report is exact.
 */
class LegacyEntryImporter
{
    /** Old translations written by the AI service under this type can't be told apart by type. */
    private const AMBIGUOUS_TRANSLATION_TYPE = 'App\\Models\\ContentManager';

    /** @var list<int> Entries copied in this run. */
    private array $created = [];

    public function __construct(
        private Locales $locales,
        private LocalizationService $localizations,
        private RevisionService $revisions,
        private MediaUsageService $mediaUsages,
    ) {}

    /**
     * @return array{dry_run: bool, terms: array{created: int, skipped: int}, types: list<array<string, mixed>>, warnings: list<string>}
     */
    public function run(bool $dryRun = true, ?string $onlyType = null): array
    {
        $this->created = [];
        $report = ['dry_run' => $dryRun, 'terms' => ['created' => 0, 'skipped' => 0], 'types' => [], 'warnings' => []];

        DB::beginTransaction();
        try {
            $termIds = $this->importTerms($report);

            $types = ContentType::withTrashed()->when($onlyType, fn ($query) => $query->where('api_id', $onlyType))->orderBy('id')->get();
            foreach ($types as $type) {
                $report['types'][] = $this->importType($type, $termIds, $report['warnings']);
            }

            $this->relinkEntries();

            $ambiguous = Schema::hasTable('translatable_contents')
                ? DB::table('translatable_contents')->where('translatable_type', self::AMBIGUOUS_TRANSLATION_TYPE)->count() : 0;
            if ($ambiguous > 0) {
                $report['warnings'][] = "{$ambiguous} AI translation rows are stored without their content type (translatable_type = ContentManager) and were not copied.";
            }

            $dryRun ? DB::rollBack() : DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        return $report;
    }

    /**
     * Links between entries in article text carry the old row ids; point them at the copies.
     */
    private function relinkEntries(): void
    {
        $typeIds = ContentType::withTrashed()->pluck('id', 'api_id');
        EntryLocalization::whereIn('entry_id', $this->created)->where('data', 'like', '%data-entry-id%')->each(function (EntryLocalization $localization) use ($typeIds) {
            $data = array_map(fn ($value) => ! is_string($value) ? $value : preg_replace_callback('/<a\b[^>]*data-entry-id="(\d+)"[^>]*>/', function (array $match) use ($typeIds) {
                preg_match('/data-entry-type="([^"]+)"/', $match[0], $type);
                $id = Entry::withTrashed()->where('content_type_id', $typeIds[$type[1] ?? ''] ?? 0)->where('legacy_id', $match[1])->value('id');

                return $id ? str_replace("data-entry-id=\"{$match[1]}\"", "data-entry-id=\"{$id}\"", $match[0]) : $match[0];
            }, $value), $localization->data ?? []);
            $localization->update(['data' => $data]);
        });
    }

    /**
     * Categories and tags become terms. Returns [kind][old id] => term id.
     *
     * @param  array<string, mixed>  $report
     * @return array<string, array<int, int>>
     */
    private function importTerms(array &$report): array
    {
        $typeIds = ContentType::withTrashed()->pluck('id', 'api_id');
        $map = ['category' => [], 'tag' => []];

        foreach (['category' => 'categories', 'tag' => 'tags'] as $kind => $table) {
            if (! Schema::hasTable($table)) {
                continue;
            }
            $rows = DB::table($table)->orderBy('id')->get();
            foreach ($rows as $row) {
                $existing = Term::withTrashed()->where('kind', $kind)->where('legacy_id', $row->id)->first();
                if ($existing) {
                    $map[$kind][$row->id] = $existing->id;
                    $report['terms']['skipped']++;

                    continue;
                }
                $typeId = isset($row->content_type) && $row->content_type !== null ? ($typeIds[$row->content_type] ?? null) : null;
                $term = new Term([
                    'kind' => $kind,
                    'content_type_id' => $typeId,
                    'slug' => $this->freeTermSlug($kind, $typeId, (string) ($row->slug ?: $this->localizations->slugify((string) $row->name)) ?: "{$kind}-{$row->id}"),
                    'name' => (string) $row->name,
                    'description' => $row->description ?? null,
                    'icon' => $row->icon ?? null,
                    'color' => $row->color ?? null,
                    'meta' => isset($row->meta_data) ? (json_decode((string) $row->meta_data, true) ?: null) : null,
                    'order' => (int) ($row->order ?? 0),
                    'is_active' => (bool) ($row->is_active ?? true),
                    'legacy_id' => $row->id,
                ]);
                $term->created_at = $row->created_at ?? now();
                $term->deleted_at = $row->deleted_at ?? null;
                $term->save();
                $map[$kind][$row->id] = $term->id;
                $report['terms']['created']++;
            }
            // Parents once every term of the kind exists.
            foreach ($rows as $row) {
                if (! empty($row->parent_id) && isset($map[$kind][$row->parent_id])) {
                    Term::withTrashed()->whereKey($map[$kind][$row->id])->update(['parent_id' => $map[$kind][$row->parent_id]]);
                }
            }
        }

        return $map;
    }

    /**
     * @param  array<string, array<int, int>>  $termIds
     * @param  list<string>  $warnings
     * @return array<string, mixed>
     */
    private function importType(ContentType $type, array $termIds, array &$warnings): array
    {
        $result = ['type' => $type->api_id, 'table' => $type->table_name, 'rows' => 0, 'created' => 0, 'skipped' => 0, 'translations' => 0, 'term_links' => 0, 'comments_linked' => 0];

        if (! $type->table_name || ! Schema::hasTable($type->table_name)) {
            $warnings[] = "{$type->api_id}: table {$type->table_name} is missing; nothing to copy.";

            return $result;
        }

        $schema = new EntrySchema($type);
        $base = $this->locales->base();
        $languageCodes = Schema::hasTable('languages') ? DB::table('languages')->pluck('code', 'id') : collect();
        $columns = Schema::getColumnListing($type->table_name);

        DB::table($type->table_name)->orderBy('id')->chunk(200, function ($rows) use ($type, $schema, $base, $languageCodes, $columns, $termIds, &$result) {
            foreach ($rows as $row) {
                $result['rows']++;
                if (Entry::withTrashed()->where('content_type_id', $type->id)->where('legacy_id', $row->id)->exists()) {
                    $result['skipped']++;

                    continue;
                }

                $entry = $this->copyRow($type, $schema, $row, $columns, $base);
                $this->created[] = $entry->id;
                $result['created']++;
                $result['translations'] += $this->copyTranslations($type, $schema, $entry, $row, $languageCodes, $base);
                $result['term_links'] += $this->copyTerms($type, $entry, $row, $termIds);
                $result['comments_linked'] += DB::table('comments')->where('content_type_id', $type->id)->where('entry_id', $row->id)->update(['shared_entry_id' => $entry->id]);

                $entry->unsetRelation('localizations');
                $this->revisions->snapshot($entry, null, __('admin.entries.imported_from', ['table' => $type->table_name]));
                $this->mediaUsages->sync($entry, $schema);
            }
        });

        return $result;
    }

    /**
     * @param  list<string>  $columns
     */
    private function copyRow(ContentType $type, EntrySchema $schema, object $row, array $columns, string $base): Entry
    {
        // Values: the old `data` JSON column (if any), then real columns, per field.
        $legacyData = in_array('data', $columns, true) ? (json_decode((string) ($row->data ?? ''), true) ?: []) : [];
        $values = [];
        foreach ($schema->fields() as $key => $field) {
            $value = property_exists($row, $key) ? $row->{$key} : ($legacyData[$key] ?? null);
            if (in_array($field->type, ['json', 'gallery'], true) && is_string($value)) {
                $value = json_decode($value, true) ?? $value;
            }
            $values[$key] = $value;
        }
        $split = $schema->split($values);

        $publishedAt = isset($row->published_at) && $row->published_at ? Carbon::parse($row->published_at) : null;
        $status = match ($row->status ?? 'draft') {
            'published' => $publishedAt?->isFuture() ? 'scheduled' : 'published',
            'archived' => 'archived',
            default => 'draft', // draft, trash and anything unknown
        };
        $deletedAt = $row->deleted_at ?? (($row->status ?? null) === 'trash' ? ($row->updated_at ?? now()) : null);

        $entry = new Entry([
            'content_type_id' => $type->id,
            'status' => $status,
            'author_id' => $this->userId($row->created_by ?? null),
            'first_published_at' => $row->first_published_at ?? null,
            'published_at' => $publishedAt,
            'last_published_at' => $status === 'published' ? $publishedAt : null,
            'data' => $split['shared'],
            'is_featured' => (bool) ($row->is_featured ?? false),
            'comments_enabled' => match ($row->comments_override ?? null) { 'show' => true, 'hide' => false, default => null },
            'view_count' => (int) ($row->view_count ?? 0),
            'legacy_id' => $row->id,
            'created_by' => $this->userId($row->created_by ?? null),
            'updated_by' => $this->userId($row->updated_by ?? null),
            'published_by' => $this->userId($row->published_by ?? null),
        ]);
        $entry->created_at = $row->created_at ?? now();
        $entry->updated_at = $row->updated_at ?? now();
        $entry->deleted_at = $deletedAt;
        $entry->save();

        $seo = isset($row->seo_settings) ? (json_decode((string) $row->seo_settings, true) ?: []) : [];
        $titleKey = $schema->titleKey();
        $title = $titleKey ? ($values[$titleKey] ?? null) : null;
        $this->writeLocalization($entry, $schema, $base, [
            'title' => $title,
            'slug' => $row->slug ?? null,
            'data' => $split['localized'],
            'seo' => $seo,
            'status' => in_array($status, ['published', 'scheduled'], true) ? 'published' : 'draft',
            'published_at' => $status === 'published' ? $publishedAt : null,
        ]);

        return $entry;
    }

    private function copyTranslations(ContentType $type, EntrySchema $schema, Entry $entry, object $row, $languageCodes, string $base): int
    {
        if (! Schema::hasTable('translatable_contents')) {
            return 0;
        }

        $rows = DB::table('translatable_contents')->where('translatable_type', $type->table_name)->where('translatable_id', $row->id)->get();
        $byLocale = [];
        foreach ($rows as $translation) {
            $locale = $languageCodes[$translation->language_id] ?? null;
            if (! $locale || $locale === $base || ! $schema->fields()->has($translation->field_name)) {
                continue;
            }
            $value = $translation->field_value;
            $decoded = is_string($value) ? json_decode($value, true) : null;
            $byLocale[$locale]['data'][$translation->field_name] = match (true) {
                in_array($schema->fields()->get($translation->field_name)->type, RichText::FIELD_TYPES, true) => RichText::clean($value),
                is_array($decoded) => $decoded,
                default => $value,
            };
            $byLocale[$locale]['machine'] = ($byLocale[$locale]['machine'] ?? true) && (bool) $translation->is_ai_translated;
        }

        $titleKey = $schema->titleKey();
        foreach ($byLocale as $locale => $values) {
            $this->writeLocalization($entry, $schema, $locale, [
                'title' => $titleKey ? ($values['data'][$titleKey] ?? null) : null,
                'slug' => null,
                'data' => $values['data'],
                'seo' => [],
                'status' => $entry->status === 'published' ? 'published' : 'draft',
                'published_at' => $entry->status === 'published' ? $entry->published_at : null,
                'is_machine_translated' => $values['machine'],
            ]);
        }

        return $rows->count();
    }

    /**
     * @param  array<string, array<int, int>>  $termIds
     */
    private function copyTerms(ContentType $type, Entry $entry, object $row, array $termIds): int
    {
        $links = [];
        foreach (['category' => ['content_categories', 'category_id', 'categorizable_id'], 'tag' => ['content_tags', 'tag_id', 'taggable_id']] as $kind => [$table, $termColumn, $idColumn]) {
            if (! Schema::hasTable($table)) {
                continue;
            }
            $old = DB::table($table)->where($idColumn, $row->id)->where('content_type', $type->api_id)->orderBy('id')->pluck($termColumn);
            foreach ($old as $order => $oldId) {
                if (isset($termIds[$kind][$oldId])) {
                    $links[$termIds[$kind][$oldId]] = ['order' => $order];
                }
            }
        }
        $entry->terms()->sync($links);

        return count($links);
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function writeLocalization(Entry $entry, EntrySchema $schema, string $locale, array $values): void
    {
        $slugSource = filled($values['slug']) ? (string) $values['slug'] : (string) ($values['title'] ?? '');
        $slug = $slugSource === '' ? null : $this->freeEntrySlug($entry, $locale, filled($values['slug']) ? $slugSource : $this->localizations->slugify($slugSource));

        EntryLocalization::create([
            'entry_id' => $entry->id,
            'content_type_id' => $entry->content_type_id,
            'locale' => $locale,
            'slug' => $slug,
            'title' => $values['title'],
            'data' => $values['data'],
            'seo' => $values['seo'],
            'search_text' => $schema->searchText($values['title'], $values['data']),
            'status' => $values['status'],
            'published_at' => $values['published_at'],
            'is_machine_translated' => $values['is_machine_translated'] ?? false,
        ]);
    }

    private function freeEntrySlug(Entry $entry, string $locale, string $slug): string
    {
        $candidate = $slug;
        for ($n = 2; EntryLocalization::where('content_type_id', $entry->content_type_id)->where('locale', $locale)->where('slug', $candidate)->exists(); $n++) {
            $candidate = "{$slug}-{$n}";
        }

        return $candidate;
    }

    private function freeTermSlug(string $kind, ?int $typeId, string $slug): string
    {
        $candidate = $slug;
        for ($n = 2; Term::withTrashed()->where('kind', $kind)->where('scope_key', $typeId ?? 0)->where('slug', $candidate)->exists(); $n++) {
            $candidate = "{$slug}-{$n}";
        }

        return $candidate;
    }

    private function userId(mixed $id): ?int
    {
        return $id && DB::table('users')->where('id', $id)->exists() ? (int) $id : null;
    }
}
