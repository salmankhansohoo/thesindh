<?php

namespace Tests\Concerns;

use App\Models\Entries\Entry;
use App\Services\Entries\LegacyEntryImporter;
use Illuminate\Support\Facades\DB;

/**
 * For running an existing content test again on the shared entries (Phase 3.5): turn on
 * cms.shared_entries in setUp(), and every entry the test creates is copied into the shared
 * tables (the importer cms:migrate-entries uses) and removed from the old table, so only the
 * shared storage can answer. The test gets the new entry's id.
 */
trait RunsOnSharedEntries
{
    protected function useSharedEntries(): void
    {
        config(['cms.shared_entries' => true]);
    }

    protected function createEntry(string $apiId = 'history', array $attributes = []): int
    {
        $legacyId = parent::createEntry($apiId, $attributes);
        app(LegacyEntryImporter::class)->run(false, $apiId);
        $entryId = (int) Entry::withTrashed()->where('content_type_id', $this->contentType($apiId)->id)->where('legacy_id', $legacyId)->value('id');

        DB::table($this->contentType($apiId)->table_name)->where('id', $legacyId)->delete();

        return $entryId;
    }
}
