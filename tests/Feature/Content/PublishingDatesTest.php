<?php

namespace Tests\Feature\Content;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.3: publication dates survive every save path (EntryPublishing).
 */
class PublishingDatesTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    public function test_unpublishing_and_republishing_keeps_the_dates(): void
    {
        $editor = $this->userWithRole('editor');
        $this->travelTo('2026-01-10 09:00');
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Ranikot']);
        $id = (int) DB::table('content_history')->value('id');

        $this->travelTo('2026-03-01 12:00');
        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), ['status' => 'draft', 'title' => 'Ranikot']);
        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), ['status' => 'published', 'title' => 'Ranikot']);

        $entry = $this->entry('history', $id);
        expect(Carbon::parse($entry->published_at)->toDateString())->toBe('2026-01-10')
            ->and(Carbon::parse($entry->first_published_at)->toDateString())->toBe('2026-01-10');
    }

    public function test_editors_can_back_date_or_schedule(): void
    {
        $editor = $this->userWithRole('editor');
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Old news', 'published_at' => '2020-05-01T10:00']);
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Coming soon', 'published_at' => now()->addWeek()->format('Y-m-d\TH:i')]);

        $old = DB::table('content_history')->where('title', 'Old news')->first();
        $scheduled = DB::table('content_history')->where('title', 'Coming soon')->first();

        expect(Carbon::parse($old->published_at)->toDateString())->toBe('2020-05-01');
        $this->get("/history/{$scheduled->slug}")->assertNotFound();
    }

    public function test_authors_cannot_change_the_publication_date(): void
    {
        $author = $this->userWithRole('author');
        $id = $this->createEntry('history', ['created_by' => $author->id, 'published_at' => '2026-01-01 00:00:00']);

        $this->actingAs($author)->put($this->collectionUrl('history', "/{$id}"), ['status' => 'published', 'title' => 'Edited', 'published_at' => '2030-01-01T00:00']);

        expect(Carbon::parse($this->entry('history', $id)->published_at)->toDateString())->toBe('2026-01-01');
    }

    public function test_the_publish_toggle_sets_the_first_date_and_keeps_it(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));
        $first = $this->entry('history', $id);
        expect($first->published_at)->not->toBeNull()
            ->and($first->first_published_at)->not->toBeNull();

        $this->travel(1)->day();
        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));
        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));

        expect($this->entry('history', $id)->published_at)->toBe($first->published_at);
    }

    public function test_bulk_publish_keeps_each_entrys_existing_date(): void
    {
        $editor = $this->userWithRole('editor');
        $live = $this->createEntry('history', ['published_at' => '2025-06-01 08:00:00']);
        $draft = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'publish', 'entries' => [$live, $draft]]);

        expect($this->entry('history', $live)->published_at)->toStartWith('2025-06-01')
            ->and($this->entry('history', $draft)->published_at)->not->toBeNull();
    }

    public function test_archived_entries_leave_the_site_but_keep_their_dates(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['slug' => 'archived-one', 'published_at' => '2025-02-02 10:00:00']);

        $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'archive', 'entries' => [$id]]);

        expect($this->entry('history', $id)->status)->toBe('archived')
            ->and($this->entry('history', $id)->published_at)->toStartWith('2025-02-02');
        $this->get('/history/archived-one')->assertNotFound();
    }
}
