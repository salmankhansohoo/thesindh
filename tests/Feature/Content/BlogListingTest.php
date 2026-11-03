<?php

namespace Tests\Feature\Content;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\GlobalSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.6 (M-15): blog filters run in SQL before paging, and articles show their real author.
 */
class BlogListingTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
        $this->createPostsType();
    }

    public function test_category_and_tag_filters_find_entries_beyond_the_first_page(): void
    {
        // The two Sufi posts are the oldest, so without SQL filtering they would sit on page 2
        $sufi = [
            $this->createEntry('posts', ['slug' => 'shah-latif', 'published_at' => now()->subYears(2)]),
            $this->createEntry('posts', ['slug' => 'sachal-sarmast', 'published_at' => now()->subYears(2)]),
        ];
        foreach (range(1, 13) as $n) {
            $this->createEntry('posts', ['published_at' => now()->subDays($n)]);
        }
        $this->categorise($sufi, 'Sufi poets', 'sufi-poets');
        $this->tag([$sufi[0]], 'Bhit Shah', 'bhit-shah');

        $this->get('/posts?category=sufi-poets')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('posts.total', 2)
                ->count('posts.data', 2)
                ->where('posts.data.0.category.slug', 'sufi-poets')
                ->where('categories', [['id' => 1, 'name' => 'Sufi poets', 'slug' => 'sufi-poets', 'count' => 2]]));

        $this->get('/posts?tag=bhit-shah')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('posts.total', 1)
                ->where('posts.data.0.slug', 'shah-latif')
                ->where('posts.data.0.tags.0.slug', 'bhit-shah'));

        $this->get('/posts')
            ->assertInertia(fn (AssertableInertia $page) => $page->where('posts.total', 15)->count('posts.data', 12));
    }

    public function test_history_honours_the_category_filter(): void
    {
        $kept = $this->createEntry('history', ['slug' => 'ranikot']);
        $this->createEntry('history', ['slug' => 'makli']);
        $this->categorise([$kept], 'Forts', 'forts', 'history');

        $this->get('/history?category=forts')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('historyItems.total', 1)
                ->where('historyItems.data.0.slug', 'ranikot'));
    }

    public function test_articles_show_the_user_who_wrote_them(): void
    {
        $writer = $this->userWithRole('author');
        $writer->update(['name' => 'Amar Jaleel']);
        $this->createEntry('posts', ['slug' => 'his-story', 'created_by' => $writer->id]);
        $this->createEntry('posts', ['slug' => 'imported', 'created_by' => null]);
        GlobalSetting::setSetting('site_name', 'The Sindh');

        $this->get('/posts/his-story')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('post.author.name', 'Amar Jaleel')
                ->where('post.author.slug', 'amar-jaleel'));

        $this->get('/posts/imported')
            ->assertInertia(fn (AssertableInertia $page) => $page->where('post.author.name', 'The Sindh'));

        $this->get('/author/amar-jaleel')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('author.name', 'Amar Jaleel')
                ->count('posts', 1)
                ->where('posts.0.slug', 'his-story'));

        $this->get('/author/the-sindh')
            ->assertInertia(fn (AssertableInertia $page) => $page->count('posts', 1)->where('posts.0.slug', 'imported'));

        $this->get('/author/admin')->assertNotFound();
    }

    /**
     * @param  list<int>  $entryIds
     */
    protected function categorise(array $entryIds, string $name, string $slug, string $type = 'posts'): void
    {
        $categoryId = DB::table('categories')->insertGetId(['name' => $name, 'slug' => $slug, 'content_type' => $type, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);

        foreach ($entryIds as $id) {
            DB::table('content_categories')->insert(['category_id' => $categoryId, 'categorizable_type' => 'App\\Models\\ContentManager', 'categorizable_id' => $id, 'content_type' => $type, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    /**
     * @param  list<int>  $entryIds
     */
    protected function tag(array $entryIds, string $name, string $slug): void
    {
        $tagId = DB::table('tags')->insertGetId(['name' => $name, 'slug' => $slug, 'content_type' => 'posts', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);

        foreach ($entryIds as $id) {
            DB::table('content_tags')->insert(['tag_id' => $tagId, 'taggable_type' => 'App\\Models\\ContentManager', 'taggable_id' => $id, 'content_type' => 'posts', 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    /** The blog (`/posts`) reads the `posts` collection, which the test database doesn't have by default. */
    private function createPostsType(): void
    {
        $contentType = ContentType::create([
            'name' => 'Posts', 'api_id' => 'posts', 'singular_name' => 'Post', 'plural_name' => 'Posts',
            'kind' => 'collection', 'table_name' => 'content_posts', 'is_published' => true,
            'is_frontend_enabled' => true, 'is_api_enabled' => true, 'fields' => [],
        ]);

        foreach (['title' => 'text', 'excerpt' => 'textarea', 'content' => 'richtext'] as $apiId => $type) {
            ContentTypeField::create([
                'content_type_id' => $contentType->id, 'name' => ucfirst($apiId), 'api_id' => $apiId, 'type' => $type,
                'options' => [], 'validations' => [], 'order' => 0, 'is_required' => false, 'is_unique' => false,
            ]);
        }

        $contentType->syncFieldsJsonFromRows();
        $contentType->createDynamicTable();
    }
}
