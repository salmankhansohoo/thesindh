<?php

namespace Tests\Feature\Entries;

use Tests\Concerns\RunsOnSharedEntries;
use Tests\Feature\Content\ArticleRenderingTest;

/** Phase 4.2 again on the shared entries. */
class SharedArticleRenderingTest extends ArticleRenderingTest
{
    use RunsOnSharedEntries;

    protected function setUp(): void
    {
        parent::setUp();

        $this->useSharedEntries();
    }
}
