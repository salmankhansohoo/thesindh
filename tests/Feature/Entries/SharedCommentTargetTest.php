<?php

namespace Tests\Feature\Entries;

use Tests\Concerns\RunsOnSharedEntries;
use Tests\Feature\CommentTargetTest;

/**
 * Phase 3.5: the public comment rules again on the shared entries.
 */
class SharedCommentTargetTest extends CommentTargetTest
{
    use RunsOnSharedEntries;

    protected function setUp(): void
    {
        parent::setUp();

        $this->useSharedEntries();
    }
}
