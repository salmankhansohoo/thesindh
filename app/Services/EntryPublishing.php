<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;

/**
 * Publication dates for content entries, the same for every way an entry is saved
 * (form, publish toggle, bulk actions):
 *
 * - first_published_at: when the entry first went live; set once, never changed.
 * - published_at: when the entry is (or will be) live from. It is kept when an entry is
 *   unpublished and republished, so dates don't jump; editors may set it to back-date or
 *   schedule an entry (a future date keeps it hidden until then).
 * - Saving as draft or archived never erases either date.
 */
class EntryPublishing
{
    /** @var array<string, bool> */
    private array $hasFirstPublished = [];

    /**
     * Columns to write when an entry is saved with $status.
     *
     * @param  object|null  $entry  the current row, or null when creating
     * @param  string|null  $requestedPublishedAt  a date chosen in the form (pass null unless the user may publish)
     * @return array<string, mixed>
     */
    public function columnsFor(?object $entry, string $status, ?string $requestedPublishedAt, string $table, ?int $actorId): array
    {
        $columns = [];
        $override = filled($requestedPublishedAt) ? Carbon::parse($requestedPublishedAt) : null;

        if ($override) {
            $columns['published_at'] = $override;
        }

        if ($status !== 'published') {
            return $columns;
        }

        $wasPublished = ($entry->status ?? null) === 'published';
        $publishedAt = $override ?? ($entry->published_at ?? null) ?? now();

        if (! $wasPublished) {
            $columns['published_at'] = $publishedAt;
            $columns['published_by'] = $actorId;
        }

        if ($this->tracksFirstPublication($table) && empty($entry->first_published_at)) {
            $columns['first_published_at'] = $publishedAt;
        }

        return $columns;
    }

    private function tracksFirstPublication(string $table): bool
    {
        return $this->hasFirstPublished[$table] ??= Schema::hasColumn($table, 'first_published_at');
    }
}
