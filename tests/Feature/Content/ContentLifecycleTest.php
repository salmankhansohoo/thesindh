<?php

namespace Tests\Feature\Content;

use App\Models\Category;
use App\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Characterisation tests: how the admin content lifecycle behaves today.
 *
 * These pin current, intended behaviour so Phase 0 fixes don't change it by accident.
 * Known defects live in KnownDefectsTest instead.
 */
class ContentLifecycleTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_guests_are_sent_to_login(): void
    {
        $this->get($this->collectionUrl('history'))->assertRedirect('/login');
        $this->post($this->collectionUrl('history'), ['status' => 'draft', 'title' => 'X'])->assertRedirect('/login');
    }

    public function test_users_without_content_access_are_forbidden(): void
    {
        // A signed-in account with no role (Viewers may look at lists since 2.4).
        $subscriber = \App\Models\User::factory()->create();

        $this->actingAs($subscriber)->get($this->collectionUrl('history'))->assertForbidden();
        $this->actingAs($subscriber)->post($this->collectionUrl('history'), ['status' => 'draft', 'title' => 'X'])->assertForbidden();
    }

    public function test_quick_create_makes_an_empty_draft_and_opens_the_editor(): void
    {
        $editor = $this->userWithRole('editor');

        $response = $this->actingAs($editor)->post($this->collectionUrl('history', '/quick-create'));

        $entry = DB::table('content_history')->latest('id')->first();
        $response->assertRedirect($this->collectionUrl('history', "/{$entry->id}/edit"));

        expect($entry->status)->toBe('draft')
            ->and($entry->slug)->toStartWith('draft-')
            ->and($entry->published_at)->toBeNull()
            ->and((int) $entry->created_by)->toBe($editor->id);
    }

    public function test_storing_a_draft_generates_a_slug_and_records_the_author(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->post($this->collectionUrl('history'), [
            'status' => 'draft',
            'title' => 'Mohenjo Daro',
            'excerpt' => 'An Indus Valley city.',
        ])->assertRedirect($this->collectionUrl('history'))->assertSessionHasNoErrors();

        $entry = DB::table('content_history')->where('title', 'Mohenjo Daro')->first();

        expect($entry)->not->toBeNull()
            ->and($entry->slug)->toBe('mohenjo-daro')
            ->and($entry->status)->toBe('draft')
            ->and($entry->published_at)->toBeNull()
            ->and((int) $entry->created_by)->toBe($editor->id)
            ->and((int) $entry->updated_by)->toBe($editor->id);
    }

    public function test_duplicate_titles_get_unique_slugs(): void
    {
        $editor = $this->userWithRole('editor');

        foreach ([1, 2] as $_) {
            $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'draft', 'title' => 'Makli']);
        }

        expect(DB::table('content_history')->where('title', 'Makli')->pluck('slug')->sort()->values()->all())
            ->toBe(['makli', 'makli-1']);
    }

    public function test_title_is_required(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'draft'])
            ->assertSessionHasErrors('title');

        expect(DB::table('content_history')->count())->toBe(0);
    }

    public function test_status_must_be_draft_published_or_archived(): void
    {
        $editor = $this->userWithRole('editor');

        // "archived" became valid in milestone 1.3; anything else is still refused.
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'trash', 'title' => 'X'])
            ->assertSessionHasErrors('status');
    }

    public function test_storing_as_published_sets_the_publish_date_and_publisher(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Kot Diji']);

        $entry = DB::table('content_history')->where('title', 'Kot Diji')->first();

        expect($entry->status)->toBe('published')
            ->and($entry->published_at)->not->toBeNull()
            ->and((int) $entry->published_by)->toBe($editor->id);
    }

    public function test_seo_fields_are_stored_with_the_entry(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->post($this->collectionUrl('history'), [
            'status' => 'draft',
            'title' => 'Ranikot',
            'meta_title' => 'Ranikot Fort',
            'meta_description' => 'The great wall of Sindh.',
        ]);

        $seo = json_decode(DB::table('content_history')->where('title', 'Ranikot')->value('seo_settings'), true);

        expect($seo['meta_title'])->toBe('Ranikot Fort')
            ->and($seo['meta_description'])->toBe('The great wall of Sindh.');
    }

    public function test_updating_an_entry_changes_its_fields_and_editor(): void
    {
        $author = $this->userWithRole('editor');
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['title' => 'Old title', 'slug' => 'old-title', 'status' => 'draft', 'published_at' => null, 'created_by' => $author->id]);

        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), [
            'status' => 'draft',
            'title' => 'New title',
            'slug' => 'old-title',
        ])->assertRedirect($this->collectionUrl('history', "/{$id}/edit"))->assertSessionHasNoErrors();

        $entry = $this->entry('history', $id);

        expect($entry->title)->toBe('New title')
            ->and($entry->slug)->toBe('old-title')
            ->and((int) $entry->created_by)->toBe($author->id)
            ->and((int) $entry->updated_by)->toBe($editor->id);
    }

    public function test_publishing_a_draft_through_update_sets_the_publish_date(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), [
            'status' => 'published',
            'title' => 'Now live',
        ]);

        $entry = $this->entry('history', $id);

        expect($entry->status)->toBe('published')
            ->and($entry->published_at)->not->toBeNull()
            ->and((int) $entry->published_by)->toBe($editor->id);
    }

    public function test_categories_and_tags_are_replaced_on_update(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history');
        $first = Category::create(['name' => 'Mughal era', 'slug' => 'mughal-era', 'content_type' => 'history']);
        $second = Category::create(['name' => 'Talpur era', 'slug' => 'talpur-era', 'content_type' => 'history']);
        $tag = Tag::create(['name' => 'Forts', 'slug' => 'forts', 'content_type' => 'history']);

        $payload = ['status' => 'published', 'title' => 'Tagged'];

        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), $payload + ['category_ids' => [$first->id], 'tag_ids' => [$tag->id]]);
        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$id}"), $payload + ['category_ids' => [$second->id], 'tag_ids' => []]);

        expect(DB::table('content_categories')->where('categorizable_id', $id)->where('content_type', 'history')->pluck('category_id')->all())
            ->toBe([$second->id])
            ->and(DB::table('content_tags')->where('taggable_id', $id)->where('content_type', 'history')->count())
            ->toBe(0);
    }

    public function test_deleting_moves_an_entry_to_trash_and_restore_brings_it_back(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history');

        $this->actingAs($editor)->delete($this->collectionUrl('history', "/{$id}"))
            ->assertRedirect($this->collectionUrl('history'));

        expect($this->entry('history', $id)->deleted_at)->not->toBeNull();

        $this->actingAs($editor)->post($this->collectionUrl('history', "/{$id}/restore"));

        expect($this->entry('history', $id)->deleted_at)->toBeNull();
    }

    public function test_deleting_a_trashed_entry_removes_it_permanently(): void
    {
        $id = $this->createEntry('history', ['deleted_at' => now()]);

        // Since milestone 0.5 only admins (manage-content-types) may delete permanently.
        $this->actingAs($this->userWithRole('editor'))->delete($this->collectionUrl('history', "/{$id}"))->assertForbidden();
        $this->actingAs($this->userWithRole('admin'))->delete($this->collectionUrl('history', "/{$id}"));

        expect($this->entry('history', $id))->toBeNull();
    }

    public function test_bulk_actions_publish_unpublish_trash_and_restore(): void
    {
        $editor = $this->userWithRole('editor');
        $ids = [
            $this->createEntry('history', ['status' => 'draft', 'published_at' => null]),
            $this->createEntry('history', ['status' => 'draft', 'published_at' => null]),
        ];
        $bulk = fn (string $action) => $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => $action, 'entries' => $ids]);
        $rows = fn () => DB::table('content_history')->whereIn('id', $ids)->get();

        $bulk('publish');
        expect($rows()->pluck('status')->unique()->all())->toBe(['published'])
            ->and($rows()->whereNull('published_at')->count())->toBe(0);

        $bulk('draft');
        expect($rows()->pluck('status')->unique()->all())->toBe(['draft']);

        $bulk('delete');
        expect($rows()->whereNull('deleted_at')->count())->toBe(0);

        $bulk('restore');
        expect($rows()->whereNotNull('deleted_at')->count())->toBe(0);
    }

    public function test_bulk_action_without_entries_does_nothing(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'publish', 'entries' => []])
            ->assertSessionHas('error', 'No entries selected.');

        expect($this->entry('history', $id)->status)->toBe('draft');
    }

    public function test_toggle_published_flips_the_status(): void
    {
        $editor = $this->userWithRole('editor');
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);

        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));
        expect($this->entry('history', $id)->status)->toBe('published');

        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));
        expect($this->entry('history', $id)->status)->toBe('draft');
    }

    public function test_missing_entries_return_not_found(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->put($this->collectionUrl('history', '/999'), ['status' => 'draft', 'title' => 'X'])->assertNotFound();
        $this->actingAs($editor)->delete($this->collectionUrl('history', '/999'))->assertNotFound();
    }
}
