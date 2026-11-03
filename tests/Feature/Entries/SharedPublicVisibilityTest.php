<?php

namespace Tests\Feature\Entries;

use Tests\Concerns\RunsOnSharedEntries;
use Tests\Feature\Content\PublicVisibilityTest;

/**
 * Phase 3.5: every public visibility test (pages, API, sitemaps, home counts, related links) again
 * on the shared entries.
 */
class SharedPublicVisibilityTest extends PublicVisibilityTest
{
    use RunsOnSharedEntries;

    protected function setUp(): void
    {
        parent::setUp();

        $this->useSharedEntries();
    }
}
