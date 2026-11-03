<?php

namespace App\Services;

use App\Services\Entries\EntryTable;
use Illuminate\Support\Facades\Schema;

/**
 * Schema::hasTable() and Schema::hasColumn() run a query on every call. This reads each table's
 * columns once per request and answers both from that list, so pages that check the same
 * tables many times run one query per table. The list is kept on the current request object,
 * so the next request (including the next request in a test) reads it again.
 *
 * Only for read paths (public pages, dashboards): code that changes a table should use Schema directly.
 */
class TableSchema
{
    private const ATTRIBUTE = '_table_schema_columns';

    public static function hasTable(string $table): bool
    {
        return static::columns($table) !== [];
    }

    public static function hasColumn(string $table, string $column): bool
    {
        return in_array(strtolower($column), static::columns($table), true);
    }

    /**
     * Lower-cased column names; empty when the table doesn't exist.
     *
     * @return list<string>
     */
    public static function columns(string $table): array
    {
        $attributes = request()->attributes;
        $known = $attributes->get(self::ATTRIBUTE, []);

        if (! array_key_exists($table, $known)) {
            // With shared entries on, a content table is the virtual table EntryTable reads.
            $known[$table] = app(EntryTable::class)->virtualColumns($table)
                ?? array_map('strtolower', Schema::getColumnListing($table));
            $attributes->set(self::ATTRIBUTE, $known);
        }

        return $known[$table];
    }
}
