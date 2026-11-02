<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-07): API inputs are bounded, so odd values never reach the paginator or the
 * database, and the relation endpoints read the real content tables.
 */
class ApiInputBoundsTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_relation_endpoints_list_and_search_public_entries(): void
    {
        $this->createEntry('history', ['title' => 'Ranikot Fort']);
        $this->createEntry('history', ['title' => 'Hidden draft', 'status' => 'draft', 'published_at' => null]);
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->getJson('/api/relations/history?per_page=0')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 1);

        $this->actingAs($editor)->getJson('/api/relations/history/search?search=Ranikot&per_page=-5')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.title', 'Ranikot Fort');
    }

    public function test_search_terms_are_capped(): void
    {
        $this->createEntry('history', ['title' => 'Mohenjo-daro']);

        $this->getJson('/api/content/search/global?q='.str_repeat('a', 5000))->assertOk()
            ->assertJsonPath('meta.query', str_repeat('a', 200));
        $this->getJson('/api/content/history?search='.str_repeat('b', 5000))->assertOk();
    }
}
