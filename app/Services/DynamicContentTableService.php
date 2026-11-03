<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class DynamicContentTableService
{
    public function tableExists(?string $tableName): bool
    {
        return (bool) $tableName && TableSchema::hasTable($tableName);
    }

    /**
     * Base query for a dynamic content-type table, optionally excluding soft-deleted rows.
     */
    public function query(?string $tableName, bool $excludeTrashed = true): ?Builder
    {
        if (! $this->tableExists($tableName)) {
            return null;
        }

        $query = app(\App\Services\Entries\EntryTable::class)->query($tableName);

        if ($excludeTrashed && TableSchema::hasColumn($tableName, 'deleted_at')) {
            $query->whereNull('deleted_at');
        }

        return $query;
    }

    /**
     * Count non-trashed rows in a dynamic content-type table.
     */
    public function countRows(?string $tableName): int
    {
        return $this->query($tableName)?->count() ?? 0;
    }

    /**
     * Count non-trashed rows created within an inclusive datetime range.
     */
    public function countRowsCreatedBetween(?string $tableName, string $start, string $end): int
    {
        return $this->query($tableName)
            ?->whereBetween('created_at', [$start, $end])
            ->count() ?? 0;
    }
}
