<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;

/**
 * The one rule for which content entries the public may see: on the website, in the
 * public API, in sitemaps, and in next/previous and related-article links.
 *
 * An entry is public when it is published, not in the trash, its publish date has
 * arrived (or none is set), and its author's content isn't hidden.
 */
class PublicEntryVisibility
{
    /** @var array<string, bool> */
    private array $columnCache = [];

    public function __construct(
        protected UserContentVisibilityService $userContentVisibility,
    ) {}

    /**
     * Limit a query on a content table to publicly visible entries.
     */
    public function apply(Builder $query, string $table): Builder
    {
        $query->where("{$table}.status", 'published');

        if ($this->hasColumn($table, 'deleted_at')) {
            $query->whereNull("{$table}.deleted_at");
        }

        if ($this->hasColumn($table, 'published_at')) {
            $query->where(function (Builder $dateQuery) use ($table) {
                $dateQuery->whereNull("{$table}.published_at")
                    ->orWhere("{$table}.published_at", '<=', now());
            });
        }

        $this->userContentVisibility->applyPublicAuthorFilter($query, $table);

        return $query;
    }

    /**
     * Whether one already-loaded entry row is publicly visible.
     */
    public function allows(object $entry): bool
    {
        if (($entry->status ?? null) !== 'published' || ! empty($entry->deleted_at)) {
            return false;
        }

        if (! empty($entry->published_at) && Carbon::parse($entry->published_at)->isFuture()) {
            return false;
        }

        $createdBy = isset($entry->created_by) ? (int) $entry->created_by : null;

        return ! $this->userContentVisibility->shouldHideAuthorContent($createdBy);
    }

    private function hasColumn(string $table, string $column): bool
    {
        return $this->columnCache["{$table}.{$column}"] ??= Schema::hasColumn($table, $column);
    }
}
