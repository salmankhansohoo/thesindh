<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Services\TranslationService;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Reading entries for the public site and the API (3.5). With cms.shared_entries off, a content
 * type's old table; with it on, the shared entries shaped like that old table: a sub-select named
 * after the old table with the same columns (id, slug, status, one column per field, created_by …),
 * holding the current language's values with the base language's as fallback.
 *
 * So the existing listing, filter, search, sort and pagination code keeps working; only where it
 * gets its rows changes. A scheduled entry whose date has arrived reads as "published".
 */
class EntryTable
{
    /** Columns every old content table had (ContentType::SYSTEM_COLUMNS) plus legacy_id. */
    private const SYSTEM = ['id', 'slug', 'status', 'is_featured', 'view_count', 'comments_override', 'seo_settings', 'created_by', 'updated_by',
        'published_at', 'first_published_at', 'published_by', 'created_at', 'updated_at', 'deleted_at', 'legacy_id'];

    /** @var array<string, ContentType|null> */
    private array $types = [];

    public function __construct(private Locales $locales) {}

    public static function shared(): bool
    {
        return (bool) config('cms.shared_entries');
    }

    /**
     * Rows of a content type to query like its old table (alias defaults to the old table name).
     */
    public function query(ContentType|string $type, ?string $alias = null): Builder
    {
        $contentType = $type instanceof ContentType ? $type : $this->typeForTable($type);
        $table = $type instanceof ContentType ? $type->table_name : $type;

        if (! self::shared() || ! $contentType) {
            return DB::table($alias ? "{$table} as {$alias}" : $table);
        }

        return DB::query()->fromSub($this->rows($contentType), $alias ?? $table);
    }

    /**
     * The virtual table's columns, for TableSchema (null when the table isn't a content table or
     * the shared storage is off).
     *
     * @return list<string>|null
     */
    public function virtualColumns(string $table): ?array
    {
        if (! self::shared() || ! ($type = $this->typeForTable($table))) {
            return null;
        }

        return array_values(array_unique([...self::SYSTEM, ...(new EntrySchema($type))->fields()->keys()->map(fn ($key) => strtolower($key))->all()]));
    }

    /**
     * Add views to an entry (the old tables' view_count).
     */
    public function incrementViews(ContentType $type, int $id): void
    {
        self::shared()
            ? Entry::whereKey($id)->where('content_type_id', $type->id)->increment('view_count')
            : DB::table($type->table_name)->where('id', $id)->increment('view_count');
    }

    private function rows(ContentType $type): Builder
    {
        $base = $this->locales->base();
        $current = $this->currentLocale() ?? $base;
        $grammar = DB::connection()->getQueryGrammar();
        $json = fn (string $path) => $grammar->wrap($path);

        $query = DB::table('entries as e')
            ->leftJoin('entry_localizations as b', fn ($join) => $join->on('b.entry_id', '=', 'e.id')->where('b.locale', '=', $base))
            ->where('e.content_type_id', $type->id);

        $localized = 'b';
        if ($current !== $base) {
            $query->leftJoin('entry_localizations as c', fn ($join) => $join->on('c.entry_id', '=', 'e.id')->where('c.locale', '=', $current));
            $localized = 'c';
        }
        $pick = fn (string $column) => $localized === 'b' ? $grammar->wrap("b.{$column}") : "COALESCE({$grammar->wrap("c.{$column}")}, {$grammar->wrap("b.{$column}")})";

        $query->select([
            'e.id',
            DB::raw($pick('slug').' as slug'),
            DB::raw("CASE WHEN {$grammar->wrap('e.status')} = 'scheduled' THEN 'published' ELSE {$grammar->wrap('e.status')} END as status"),
            'e.is_featured', 'e.view_count',
            DB::raw("CASE WHEN {$grammar->wrap('e.comments_enabled')} IS NULL THEN NULL WHEN {$grammar->wrap('e.comments_enabled')} = 1 THEN 'show' ELSE 'hide' END as comments_override"),
            DB::raw($pick('seo').' as seo_settings'),
            'e.author_id as created_by', 'e.updated_by', 'e.published_by', 'e.published_at', 'e.first_published_at',
            'e.created_at', 'e.updated_at', 'e.deleted_at', 'e.legacy_id',
        ]);

        // MySQL compares text from JSON byte by byte; searching and sorting must ignore case, as they
        // did on the old columns.
        $connection = DB::connection();
        $collation = in_array($connection->getDriverName(), ['mysql', 'mariadb'], true) ? $connection->getConfig('collation') : null;

        $schema = new EntrySchema($type);
        foreach ($schema->fields() as $key => $field) {
            if (in_array($key, self::SYSTEM, true)) {
                continue;
            }
            $expression = $schema->isTranslatable($field)
                ? ($localized === 'b' ? $json("b.data->{$key}") : "COALESCE({$json("c.data->{$key}")}, {$json("b.data->{$key}")})")
                : $json("e.data->{$key}");
            if ($field->type === 'boolean') {
                $expression = "CASE WHEN {$expression} IN ('true', '1', 1) THEN 1 ELSE 0 END";
            } elseif ($collation && ! in_array($field->type, ['number', 'integer', 'decimal', 'float', 'json', 'gallery'], true)) {
                $expression = "({$expression}) COLLATE {$collation}";
            }
            $query->addSelect(DB::raw("{$expression} as {$grammar->wrap($key)}"));
        }

        return $query;
    }

    private function typeForTable(string $table): ?ContentType
    {
        if (! array_key_exists($table, $this->types)) {
            $this->types[$table] = ContentType::where('table_name', $table)->first();
        }

        return $this->types[$table];
    }

    private function currentLocale(): ?string
    {
        try {
            $code = app(TranslationService::class)->getCurrentLanguage()?->code;
        } catch (\Throwable) {
            return null;
        }

        return $code && $this->locales->isActive($code) ? $code : null;
    }
}
