<?php

namespace Tests\Feature\Content;

use App\Http\Controllers\Frontend\FrontendController;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Characterisation tests: which entries the public site and public API show today.
 *
 * The curated collection pages (/history/{slug} etc.) already hide drafts, trashed and
 * future entries; the API gaps are recorded in KnownDefectsTest (S-04).
 */
class PublicVisibilityTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    public function test_a_published_entry_is_shown_on_its_collection_page(): void
    {
        $this->createEntry('history', ['title' => 'Mohenjo Daro', 'slug' => 'mohenjo-daro', 'excerpt' => 'City of the dead.']);

        $this->get('/history/mohenjo-daro')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Frontend/DynamicContent')
                ->where('entry.slug', 'mohenjo-daro')
                ->where('entry.data.title', 'Mohenjo Daro')
                ->where('entry.data.excerpt', 'City of the dead.'));
    }

    public function test_entries_can_also_be_opened_by_id(): void
    {
        $id = $this->createEntry('culture', ['slug' => 'ajrak']);

        $this->get("/culture/{$id}")->assertOk();
    }

    public function test_drafts_are_hidden(): void
    {
        $this->createEntry('history', ['slug' => 'a-draft', 'status' => 'draft', 'published_at' => null]);

        $this->get('/history/a-draft')->assertNotFound();
    }

    public function test_trashed_entries_are_hidden_on_collection_pages(): void
    {
        $this->createEntry('history', ['slug' => 'trashed', 'deleted_at' => now()]);

        $this->get('/history/trashed')->assertNotFound();
    }

    public function test_future_dated_entries_are_hidden_on_collection_pages(): void
    {
        $this->createEntry('history', ['slug' => 'embargoed', 'published_at' => now()->addDay()]);

        $this->get('/history/embargoed')->assertNotFound();
    }

    public function test_entries_of_one_collection_are_not_served_under_another(): void
    {
        $this->createEntry('history', ['slug' => 'only-history']);

        $this->get('/culture/only-history')->assertNotFound();
    }

    public function test_the_public_api_returns_a_published_entry(): void
    {
        $id = $this->createEntry('history', ['title' => 'Amri']);

        $this->getJson("/api/content/history/{$id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Amri')
            ->assertJsonPath('meta.api_id', 'history');
    }

    public function test_the_public_api_hides_drafts(): void
    {
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->getJson("/api/content/history/{$id}")->assertNotFound();
    }

    // Milestone 0.3: every public path uses one visibility rule

    public function test_the_public_api_list_shows_only_public_entries(): void
    {
        $this->createEntry('history', ['slug' => 'visible']);
        $this->hiddenEntries('history');

        $this->getJson('/api/content/history')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.slug', 'visible');
    }

    public function test_the_public_api_never_returns_private_columns(): void
    {
        $author = $this->userWithRole('author');
        $id = $this->createEntry('history', ['created_by' => $author->id, 'updated_by' => $author->id, 'published_by' => $author->id]);

        $entry = $this->getJson("/api/content/history/{$id}")->assertOk()->json('data');

        expect($entry)->toHaveKeys(['id', 'slug', 'title', 'published_at'])
            ->not->toHaveKeys(['created_by', 'updated_by', 'published_by', 'view_count', 'comments_override', 'deleted_at', 'status']);
    }

    public function test_the_public_api_finds_entries_by_their_built_in_slug(): void
    {
        $this->createEntry('history', ['slug' => 'amri', 'title' => 'Amri']);
        $this->createEntry('history', ['slug' => 'future-amri', 'published_at' => now()->addDay()]);

        $this->getJson('/api/content/history/slug/amri')->assertOk()->assertJsonPath('data.title', 'Amri');
        $this->getJson('/api/content/history/slug/future-amri')->assertNotFound();
    }

    public function test_the_public_api_search_shows_only_public_entries(): void
    {
        $this->createEntry('history', ['title' => 'Sukkur barrage']);
        $this->createEntry('history', ['title' => 'Sukkur future', 'published_at' => now()->addDay()]);
        $this->createEntry('history', ['title' => 'Sukkur trashed', 'deleted_at' => now()]);

        $this->getJson('/api/content/search/global?q=Sukkur')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.entry.title', 'Sukkur barrage');
    }

    public function test_fixed_api_paths_are_not_mistaken_for_entry_ids(): void
    {
        $routes = $this->app['router']->getRoutes();

        expect($routes->match(Request::create('/api/content/single/home'))->getActionMethod())->toBe('getSingleType')
            ->and($routes->match(Request::create('/api/content/search/global'))->getActionMethod())->toBe('search')
            ->and($routes->match(Request::create('/api/content/history/12'))->getActionMethod())->toBe('getEntry');
    }

    public function test_the_public_api_handles_bad_paging_and_private_sort_columns(): void
    {
        $this->createEntry('history');

        $this->getJson('/api/content/history?per_page=0&page=abc')->assertOk()->assertJsonPath('meta.per_page', 1)->assertJsonPath('meta.current_page', 1);
        $this->getJson('/api/content/history?per_page=500')->assertOk()->assertJsonPath('meta.per_page', 100);
        $this->getJson('/api/content/history?sort_by=created_by')->assertOk();
    }

    public function test_dynamic_entry_pages_hide_trashed_and_future_entries(): void
    {
        $this->createEntry('history', ['slug' => 'live']);
        $this->createEntry('history', ['slug' => 'trashed', 'deleted_at' => now()]);
        $this->createEntry('history', ['slug' => 'scheduled', 'published_at' => now()->addDay()]);
        $controller = app(FrontendController::class);

        expect($controller->showContentManager('history', 'live'))->not->toBeNull();

        foreach (['trashed', 'scheduled'] as $slug) {
            expect(fn () => $controller->showContentManager('history', $slug))
                ->toThrow(NotFoundHttpException::class);
        }
    }

    public function test_dynamic_entry_pages_respect_a_disabled_frontend(): void
    {
        $this->contentType('culture')->update(['is_frontend_enabled' => false]);
        $this->createEntry('culture', ['slug' => 'ajrak']);

        // The type lookup fails first (shown to visitors as a 404).
        expect(fn () => app(FrontendController::class)->showContentManager('culture', 'ajrak'))
            ->toThrow(ModelNotFoundException::class);
    }

    public function test_home_page_counts_only_public_entries(): void
    {
        $this->createEntry('history', ['slug' => 'counted']);
        $this->hiddenEntries('history');

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('stats.historicalSites', 1)
                ->count('recentContent.history', 1)
                ->where('recentContent.history.0.slug', 'counted'));
    }

    public function test_related_and_neighbouring_links_skip_hidden_entries(): void
    {
        $this->createEntry('history', ['slug' => 'current', 'published_at' => now()->subDays(2)]);
        $this->createEntry('history', ['slug' => 'older', 'published_at' => now()->subDays(3)]);
        $this->createEntry('history', ['slug' => 'newer-scheduled', 'published_at' => now()->addDay()]);
        $this->createEntry('history', ['slug' => 'newer-trashed', 'published_at' => now()->subDay(), 'deleted_at' => now()]);

        $this->get('/history/current')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('neighborEntries.previous.slug', 'older')
                ->where('neighborEntries.next', null)
                ->where('articleDiscovery.recent', fn ($cards) => collect($cards)->pluck('slug')->all() === ['older']));
    }

    public function test_sitemaps_list_only_public_entries(): void
    {
        $this->createEntry('history', ['slug' => 'in-sitemap']);
        $this->hiddenEntries('history');

        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertSee('/history/in-sitemap', false)
            ->assertDontSee('hidden-', false);
    }

    public function test_the_sitemap_is_cached_for_half_an_hour(): void
    {
        $this->createEntry('history', ['slug' => 'first-entry']);
        $this->get('/sitemap.xml')->assertSee('/history/first-entry', false);

        $this->createEntry('history', ['slug' => 'second-entry']);
        $this->get('/sitemap.xml')->assertDontSee('/history/second-entry', false);

        $this->travel(31)->minutes();
        $this->get('/sitemap.xml')->assertSee('/history/second-entry', false);
    }

    /**
     * One draft, one trashed and one scheduled entry, each with a slug starting "hidden-".
     */
    private function hiddenEntries(string $apiId): void
    {
        $this->createEntry($apiId, ['slug' => 'hidden-draft', 'status' => 'draft', 'published_at' => null]);
        $this->createEntry($apiId, ['slug' => 'hidden-trashed', 'deleted_at' => now()]);
        $this->createEntry($apiId, ['slug' => 'hidden-scheduled', 'published_at' => now()->addDay()]);
    }
}
