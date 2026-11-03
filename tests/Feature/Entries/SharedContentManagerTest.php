<?php

namespace Tests\Feature\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\Term;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 3.4.1: with cms.shared_entries on, the content manager screens read and write the shared
 * entries through the same requests and props as before.
 */
class SharedContentManagerTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        $this->withoutVite();
        config(['cms.shared_entries' => true]);
        foreach ([['sd', true, 1], ['en', false, 2]] as [$code, $default, $order]) {
            DB::table('languages')->insert(['code' => $code, 'locale' => $code, 'name' => $code, 'native_name' => $code, 'is_active' => true, 'is_frontend_active' => true,
                'is_frontend_default' => $default, 'is_default' => $default, 'sort_order' => $order, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function test_creating_editing_and_listing_go_through_the_shared_entries(): void
    {
        $editor = $this->userWithRole('editor');
        $history = $this->contentType('history');
        $category = Term::create(['kind' => 'category', 'slug' => 'ancient', 'name' => 'Ancient', 'content_type_id' => $history->id]);

        $this->actingAs($editor)->post($this->collectionUrl('history'), [
            'title' => 'موهن جو دڙو', 'excerpt' => 'Old city', 'status' => 'published',
            'meta_title' => 'Mohenjo-daro', 'category_ids' => [$category->id],
            'locale_translations' => ['en' => ['title' => 'Mohenjo-daro']],
        ])->assertRedirect();

        $entry = Entry::firstOrFail();
        expect($entry->status)->toBe('published')
            ->and($entry->localization('sd')->title)->toBe('موهن جو دڙو')
            ->and($entry->localization('en')->title)->toBe('Mohenjo-daro')
            ->and($entry->terms->pluck('id')->all())->toBe([$category->id])
            ->and(DB::table('content_history')->count())->toBe(0); // the old table is not used

        $this->actingAs($editor)->get($this->collectionUrl('history'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/ContentManager/IndexCMS')
                ->has('entries', 1)
                ->where('entries.0.title', 'موهن جو دڙو')
                ->where('entries.0.categories.0.slug', 'ancient')
                ->where('tabCounts.active', 1));

        $this->actingAs($editor)->get($this->collectionUrl('history', "/{$entry->id}/edit"))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/ContentManager/Edit')
                ->where('entry.slug', 'موهن-جو-دڙو')
                ->where('entryTranslations.en.title', 'Mohenjo-daro')
                ->where('selectedCategoryIds', [$category->id]));

        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$entry->id}"), [
            'title' => 'Mohenjo-daro (Larkana)', 'status' => 'published', 'comments_override' => 'hide', 'category_ids' => [],
        ])->assertRedirect();
        $entry->refresh();
        expect($entry->localization('sd')->title)->toBe('Mohenjo-daro (Larkana)')
            ->and($entry->comments_enabled)->toBeFalse()
            ->and($entry->terms()->count())->toBe(0)
            ->and($entry->revisions()->count())->toBe(2);
    }

    public function test_writers_send_for_review_and_cannot_touch_others_entries(): void
    {
        $author = $this->userWithRole('author');
        $this->actingAs($author)->post($this->collectionUrl('history'), ['title' => 'My draft', 'status' => 'published'])->assertRedirect();
        $mine = Entry::firstOrFail();
        expect($mine->status)->toBe('submitted');

        $other = $this->userWithRole('author');
        $this->actingAs($other)->get($this->collectionUrl('history', "/{$mine->id}/edit"))->assertForbidden();
        $this->actingAs($other)->put($this->collectionUrl('history', "/{$mine->id}"), ['title' => 'Taken', 'status' => 'draft'])->assertForbidden();

        // Errors come back under the old form's field names.
        $this->actingAs($author)->from($this->collectionUrl('history', '/create'))
            ->post($this->collectionUrl('history'), ['title' => '', 'status' => 'draft'])->assertSessionHasErrors('title');
    }

    public function test_list_actions_trash_restore_publish_copy_and_delete(): void
    {
        $editor = $this->userWithRole('editor');
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['title' => 'One', 'status' => 'draft']);
        $entry = Entry::firstOrFail();

        $this->actingAs($editor)->patch($this->collectionUrl('history', "/{$entry->id}/toggle-published"))->assertRedirect();
        expect($entry->fresh()->status)->toBe('published');

        $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'duplicate', 'entries' => [$entry->id]]);
        expect(Entry::count())->toBe(2);

        $this->actingAs($editor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'archive', 'entries' => [$entry->id]]);
        expect($entry->fresh()->status)->toBe('archived');

        $this->actingAs($editor)->delete($this->collectionUrl('history', "/{$entry->id}"));
        expect($entry->fresh()->trashed())->toBeTrue();
        $this->actingAs($editor)->post($this->collectionUrl('history', "/{$entry->id}/restore"));
        expect($entry->fresh()->trashed())->toBeFalse();

        // Deleting from the trash is for good, and needs the permanent-delete right.
        $this->actingAs($editor)->delete($this->collectionUrl('history', "/{$entry->id}"));
        $this->actingAs($editor)->delete($this->collectionUrl('history', "/{$entry->id}"))->assertForbidden();
        $this->actingAs($this->userWithRole('super-admin'))->delete($this->collectionUrl('history', "/{$entry->id}"));
        expect(Entry::withTrashed()->find($entry->id))->toBeNull();
    }

    public function test_categories_are_managed_as_terms(): void
    {
        $editor = $this->userWithRole('editor');
        $history = $this->contentType('history');
        $base = $this->collectionUrl('history', '/categories');

        $this->actingAs($editor)->post($base, ['name' => 'Talpur era'])->assertRedirect();
        $term = Term::where('kind', 'category')->firstOrFail();
        expect($term->slug)->toBe('talpur-era')->and($term->content_type_id)->toBe($history->id);

        $this->actingAs($editor)->get($base)->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/ContentManager/Categories/Index')->where('categories.0.name', 'Talpur era'));

        $this->actingAs($editor)->put("{$base}/{$term->id}", ['name' => 'Talpur period'])->assertRedirect();
        expect($term->fresh()->name)->toBe('Talpur period');

        $this->actingAs($editor)->delete("{$base}/{$term->id}")->assertRedirect();
        expect(Term::count())->toBe(0);
    }

    public function test_the_workflow_moves_entries_between_people(): void
    {
        $author = $this->userWithRole('author');
        $reviewer = $this->userWithRole('reviewer');
        $editor = $this->userWithRole('editor');
        $this->actingAs($author)->post($this->collectionUrl('history'), ['title' => 'Sufi poets', 'status' => 'draft']);
        $entry = Entry::firstOrFail();
        $move = fn ($user, array $data) => $this->actingAs($user)->post($this->collectionUrl('history', "/{$entry->id}/transition"), $data);

        // The author sees "submit" but not "publish".
        $this->actingAs($author)->get($this->collectionUrl('history', "/{$entry->id}/edit"))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('workflow.actions', fn ($actions) => collect($actions)->pluck('to')->contains('submitted') && ! collect($actions)->pluck('to')->contains('published')));
        $move($author, ['to' => 'published'])->assertForbidden();
        $move($author, ['to' => 'submitted'])->assertRedirect();

        // Requesting changes needs a note.
        $move($reviewer, ['to' => 'changes_requested'])->assertSessionHasErrors('comment');
        $move($reviewer, ['to' => 'changes_requested', 'comment' => 'Add sources'])->assertRedirect();
        expect($entry->fresh()->status)->toBe('changes_requested');

        $move($author, ['to' => 'submitted'])->assertRedirect();
        $move($editor, ['to' => 'approved'])->assertRedirect();
        $move($editor, ['to' => 'scheduled', 'published_at' => now()->addDay()->toDateTimeString()])->assertRedirect();
        expect($entry->fresh()->status)->toBe('scheduled');

        $this->actingAs($editor)->get($this->collectionUrl('history', "/{$entry->id}/edit"))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('workflow.status', 'scheduled')
                ->where('workflow.transitions', fn ($transitions) => collect($transitions)->pluck('comment')->contains('Add sources')));
    }

    public function test_revisions_are_listed_compared_and_restored(): void
    {
        $editor = $this->userWithRole('editor');
        $this->actingAs($editor)->post($this->collectionUrl('history'), ['title' => 'First', 'status' => 'draft']);
        $entry = Entry::firstOrFail();
        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$entry->id}"), ['title' => 'Second', 'status' => 'draft']);
        $first = $entry->revisions()->where('number', 1)->firstOrFail();

        $this->actingAs($editor)->get($this->collectionUrl('history', "/{$entry->id}/edit"))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('revisions', 2)->where('revisions.0.is_current', true));

        $this->actingAs($editor)->getJson($this->collectionUrl('history', "/{$entry->id}/revisions/{$first->id}/compare"))->assertOk()
            ->assertJsonPath('from', 1)->assertJsonPath('to', 2)
            ->assertJsonFragment(['field' => 'title', 'before' => 'First', 'after' => 'Second']);

        // Someone who may not edit the entry may not restore it.
        $this->actingAs($this->userWithRole('author'))->post($this->collectionUrl('history', "/{$entry->id}/revisions/{$first->id}/restore"))->assertForbidden();

        $this->actingAs($editor)->post($this->collectionUrl('history', "/{$entry->id}/revisions/{$first->id}/restore"))->assertRedirect();
        expect($entry->fresh()->localization('sd')->title)->toBe('First')->and($entry->revisions()->count())->toBe(3);
    }
}
