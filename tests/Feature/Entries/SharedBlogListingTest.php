<?php

namespace Tests\Feature\Entries;

use App\Models\Entries\Term;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\RunsOnSharedEntries;
use Tests\Feature\Content\BlogListingTest;

/**
 * Phase 3.5: the blog and listing tests again on the shared entries, with categories and tags as
 * terms.
 */
class SharedBlogListingTest extends BlogListingTest
{
    use RunsOnSharedEntries;

    protected function setUp(): void
    {
        parent::setUp();

        $this->useSharedEntries();
    }

    protected function categorise(array $entryIds, string $name, string $slug, string $type = 'posts'): void
    {
        $term = Term::create(['kind' => 'category', 'slug' => $slug, 'name' => $name, 'content_type_id' => DB::table('content_types')->where('api_id', $type)->value('id')]);
        $term->entries()->attach($entryIds);
    }

    protected function tag(array $entryIds, string $name, string $slug): void
    {
        $term = Term::create(['kind' => 'tag', 'slug' => $slug, 'name' => $name, 'content_type_id' => DB::table('content_types')->where('api_id', 'posts')->value('id')]);
        $term->entries()->attach($entryIds);
    }
}
