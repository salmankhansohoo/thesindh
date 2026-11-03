<?php

namespace App\Services;

use App\Models\GlobalSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * The public author of an entry is the user who created it (`created_by`). Entries without one
 * (imported, or the user was removed) are shown under the site name.
 */
class PublicAuthors
{
    /**
     * Authors for a page of entries, with one query.
     *
     * @param  iterable<object>  $entries  rows with a created_by column
     * @return array<int, array{id: int|null, name: string, slug: string, avatar: null, bio: null}> keyed by user id
     */
    public function forEntries(iterable $entries): array
    {
        $ids = collect($entries)->pluck('created_by')->filter()->map(fn ($id) => (int) $id)->unique()->values()->all();

        if ($ids === []) {
            return [];
        }

        return DB::table('users')->whereIn('id', $ids)->get(['id', 'name'])
            ->mapWithKeys(fn ($user) => [(int) $user->id => $this->present((int) $user->id, (string) $user->name)])
            ->all();
    }

    /**
     * @param  array<int, array<string, mixed>>  $authors  from forEntries()
     * @return array{id: int|null, name: string, slug: string, avatar: null, bio: null}
     */
    public function of(object $entry, array $authors): array
    {
        $id = isset($entry->created_by) ? (int) $entry->created_by : null;

        return $authors[$id] ?? $this->siteAuthor();
    }

    /**
     * The user behind an author slug, among the users who created entries in $table.
     *
     * @return array{id: int|null, name: string, slug: string, avatar: null, bio: null}|null
     */
    public function findBySlug(string $table, string $slug): ?array
    {
        if ($slug === $this->siteAuthor()['slug']) {
            return $this->siteAuthor();
        }

        $user = DB::table('users')
            ->whereIn('id', app(\App\Services\Entries\EntryTable::class)->query($table)->whereNotNull('created_by')->select('created_by'))
            ->get(['id', 'name'])
            ->first(fn ($user) => Str::slug((string) $user->name) === $slug);

        return $user ? $this->present((int) $user->id, (string) $user->name) : null;
    }

    /**
     * @return array{id: int|null, name: string, slug: string, avatar: null, bio: null}
     */
    public function siteAuthor(): array
    {
        $name = (string) GlobalSetting::getSetting('site_name', config('app.name'));

        return ['id' => null, 'name' => $name, 'slug' => Str::slug($name), 'avatar' => null, 'bio' => null];
    }

    /**
     * @return array{id: int, name: string, slug: string, avatar: null, bio: null}
     */
    private function present(int $id, string $name): array
    {
        return ['id' => $id, 'name' => $name, 'slug' => Str::slug($name), 'avatar' => null, 'bio' => null];
    }
}
