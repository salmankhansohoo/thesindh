<?php

namespace App\Services\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\EntryRevision;
use Illuminate\Support\Facades\DB;

/**
 * A revision per save (L-03): the entry's shared data and every localisation at that moment.
 * Restoring copies an old revision back and saves that as a new revision, so history never
 * changes. Autosaves are kept to the last few per entry.
 */
class RevisionService
{
    public const AUTOSAVES_KEPT = 5;

    public function snapshot(Entry $entry, ?int $authorId, ?string $note = null, bool $autosave = false): EntryRevision
    {
        $entry->loadMissing('localizations');

        $revision = DB::transaction(function () use ($entry, $authorId, $note, $autosave) {
            $number = (int) EntryRevision::where('entry_id', $entry->id)->lockForUpdate()->max('number') + 1;

            return EntryRevision::create([
                'entry_id' => $entry->id,
                'number' => $number,
                'status_at_save' => $entry->status,
                'data' => $entry->data ?? [],
                'localizations' => $entry->localizations->mapWithKeys(fn ($localization) => [$localization->locale => [
                    'slug' => $localization->slug,
                    'title' => $localization->title,
                    'data' => $localization->data ?? [],
                    'seo' => $localization->seo ?? [],
                    'status' => $localization->status,
                ]])->all(),
                'author_id' => $authorId,
                'note' => $note,
                'is_autosave' => $autosave,
            ]);
        });

        if ($autosave) {
            $this->pruneAutosaves($entry);
        } else {
            $entry->forceFill(['current_revision_id' => $revision->id])->saveQuietly();
        }

        return $revision;
    }

    /**
     * Put an old revision's content back (status and dates stay as they are) and record that as
     * a new revision.
     */
    public function restore(Entry $entry, EntryRevision $revision, ?int $actorId): EntryRevision
    {
        abort_unless($revision->entry_id === $entry->id, 404);

        return DB::transaction(function () use ($entry, $revision, $actorId) {
            $entry->forceFill(['data' => $revision->data ?? [], 'updated_by' => $actorId])->save();

            foreach ($revision->localizations ?? [] as $locale => $values) {
                $entry->localizations()->updateOrCreate(['locale' => $locale], [
                    'content_type_id' => $entry->content_type_id,
                    'slug' => $values['slug'] ?? null,
                    'title' => $values['title'] ?? null,
                    'data' => $values['data'] ?? [],
                    'seo' => $values['seo'] ?? [],
                ]);
            }
            $entry->unsetRelation('localizations');

            return $this->snapshot($entry, $actorId, __('admin.entries.restored_revision', ['number' => $revision->number]));
        });
    }

    /**
     * What changed between two revisions, field by field.
     *
     * @return list<array{scope: string, field: string, before: mixed, after: mixed}>
     */
    public function compare(EntryRevision $before, EntryRevision $after): array
    {
        $changes = $this->diff('shared', $before->data ?? [], $after->data ?? []);

        $locales = array_unique([...array_keys($before->localizations ?? []), ...array_keys($after->localizations ?? [])]);
        foreach ($locales as $locale) {
            $old = $before->localizations[$locale] ?? [];
            $new = $after->localizations[$locale] ?? [];
            foreach (['title', 'slug'] as $key) {
                if (($old[$key] ?? null) !== ($new[$key] ?? null)) {
                    $changes[] = ['scope' => $locale, 'field' => $key, 'before' => $old[$key] ?? null, 'after' => $new[$key] ?? null];
                }
            }
            array_push($changes, ...$this->diff($locale, $old['data'] ?? [], $new['data'] ?? []));
            array_push($changes, ...$this->diff($locale, $old['seo'] ?? [], $new['seo'] ?? [], 'seo.'));
        }

        return $changes;
    }

    private function pruneAutosaves(Entry $entry): void
    {
        $keep = EntryRevision::where('entry_id', $entry->id)->where('is_autosave', true)
            ->orderByDesc('number')->limit(self::AUTOSAVES_KEPT)->pluck('id');

        EntryRevision::where('entry_id', $entry->id)->where('is_autosave', true)->whereNotIn('id', $keep)->delete();
    }

    /**
     * @param  array<string, mixed>  $old
     * @param  array<string, mixed>  $new
     * @return list<array{scope: string, field: string, before: mixed, after: mixed}>
     */
    private function diff(string $scope, array $old, array $new, string $prefix = ''): array
    {
        $changes = [];
        foreach (array_unique([...array_keys($old), ...array_keys($new)]) as $key) {
            if (($old[$key] ?? null) != ($new[$key] ?? null)) {
                $changes[] = ['scope' => $scope, 'field' => $prefix.$key, 'before' => $old[$key] ?? null, 'after' => $new[$key] ?? null];
            }
        }

        return $changes;
    }
}
