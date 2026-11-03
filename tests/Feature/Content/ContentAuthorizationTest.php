<?php

namespace Tests\Feature\Content;

use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.5: who may create, edit, publish and delete entries (ContentEntryPolicy).
 */
class ContentAuthorizationTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    /**
     * The seeded roles produce exactly the approved matrix (also guards the
     * "Roles & permissions" reset in Database Updates, which reruns the seeder).
     */
    public function test_seeded_roles_match_the_content_permission_matrix(): void
    {
        $expected = [
            //               create publish own-edit other-edit own-draft-edit own-delete other-delete force
            'super-admin' => [true, true, true, true, true, true, true, true],
            'admin' => [true, true, true, true, true, true, true, true],
            'editor' => [true, true, true, true, true, true, true, false],
            'author' => [true, false, true, false, true, true, false, false],
            'contributor' => [true, false, false, false, true, false, false, false],
            'subscriber' => [false, false, false, false, false, false, false, false],
        ];
        $type = $this->contentType('history');

        foreach ($expected as $role => $abilities) {
            $user = $this->userWithRole($role);
            $own = (object) ['created_by' => $user->id, 'status' => 'published'];
            $ownDraft = (object) ['created_by' => $user->id, 'status' => 'draft'];
            $other = (object) ['created_by' => $user->id + 1000, 'status' => 'draft'];
            $gate = Gate::forUser($user);

            expect([
                $gate->allows('entry.create', [$type]),
                $gate->allows('entry.publish', [$type]),
                $gate->allows('entry.update', [$type, $own]),
                $gate->allows('entry.update', [$type, $other]),
                $gate->allows('entry.update', [$type, $ownDraft]),
                $gate->allows('entry.delete', [$type, $own]),
                $gate->allows('entry.delete', [$type, $other]),
                $gate->allows('entry.forceDelete', [$type]),
            ])->toBe($abilities, "Unexpected abilities for {$role}");
        }
    }

    public function test_contributors_can_write_and_edit_their_own_drafts(): void
    {
        $contributor = $this->userWithRole('contributor');

        $this->actingAs($contributor)->post($this->collectionUrl('history', '/quick-create'));
        $id = (int) DB::table('content_history')->value('id');

        $this->actingAs($contributor)->get($this->collectionUrl('history', "/{$id}/edit"))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('abilities.publish', false)->where('abilities.update', true));

        $this->actingAs($contributor)->put($this->collectionUrl('history', "/{$id}"), ['status' => 'draft', 'title' => 'My draft'])
            ->assertSessionHasNoErrors();

        expect($this->entry('history', $id)->title)->toBe('My draft');
    }

    public function test_a_published_entry_is_locked_for_its_contributor(): void
    {
        $contributor = $this->userWithRole('contributor');
        $id = $this->createEntry('history', ['created_by' => $contributor->id]);

        $this->actingAs($contributor)->get($this->collectionUrl('history', "/{$id}/edit"))->assertForbidden();
    }

    public function test_publishing_through_the_form_without_rights_saves_a_draft_and_says_so(): void
    {
        $this->actingAs($this->userWithRole('author'))
            ->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Pending review'])
            ->assertSessionHas('success', fn (string $message) => str_contains($message, 'An editor needs to publish it'));

        expect(DB::table('content_history')->where('title', 'Pending review')->value('status'))->toBe('draft');
    }

    public function test_authors_keep_their_entrys_status_when_editing(): void
    {
        $author = $this->userWithRole('author');
        $published = $this->createEntry('history', ['created_by' => $author->id, 'published_at' => now()->subDay()]);
        $draft = $this->createEntry('history', ['created_by' => $author->id, 'status' => 'draft', 'published_at' => null]);
        $originalDate = $this->entry('history', $published)->published_at;

        $this->actingAs($author)->put($this->collectionUrl('history', "/{$published}"), ['status' => 'draft', 'title' => 'Fixed typo']);
        $this->actingAs($author)->put($this->collectionUrl('history', "/{$draft}"), ['status' => 'published', 'title' => 'Ready']);

        expect($this->entry('history', $published)->status)->toBe('published')
            ->and($this->entry('history', $published)->published_at)->toBe($originalDate)
            ->and($this->entry('history', $published)->title)->toBe('Fixed typo')
            ->and($this->entry('history', $draft)->status)->toBe('draft');
    }

    public function test_editors_can_edit_and_publish_anyones_entries(): void
    {
        $id = $this->createEntry('history', ['created_by' => $this->userWithRole('author')->id, 'status' => 'draft', 'published_at' => null]);

        $this->actingAs($this->userWithRole('editor'))->put($this->collectionUrl('history', "/{$id}"), ['status' => 'published', 'title' => 'Edited']);

        expect($this->entry('history', $id)->status)->toBe('published')
            ->and($this->entry('history', $id)->title)->toBe('Edited');
    }

    public function test_one_forbidden_entry_blocks_the_whole_bulk_action(): void
    {
        $author = $this->userWithRole('author');
        $own = $this->createEntry('history', ['created_by' => $author->id]);
        $other = $this->createEntry('history', ['created_by' => $this->userWithRole('author')->id]);

        $this->actingAs($author)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'delete', 'entries' => [$own, $other]])
            ->assertForbidden();

        expect($this->entry('history', $own)->deleted_at)->toBeNull()
            ->and($this->entry('history', $other)->deleted_at)->toBeNull();
    }

    public function test_bulk_duplicates_are_drafts_owned_by_whoever_copied_them(): void
    {
        $contributor = $this->userWithRole('contributor');
        $id = $this->createEntry('history', ['created_by' => $this->userWithRole('editor')->id, 'title' => 'Original', 'is_featured' => true, 'view_count' => 50]);

        $this->actingAs($contributor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'duplicate', 'entries' => [$id]]);

        $copy = DB::table('content_history')->where('title', 'Original (Copy)')->first();
        expect($copy->status)->toBe('draft')
            ->and($copy->published_at)->toBeNull()
            ->and((int) $copy->created_by)->toBe($contributor->id)
            ->and((bool) $copy->is_featured)->toBeFalse()
            ->and((int) $copy->view_count)->toBe(0);
    }

    public function test_unknown_bulk_actions_are_rejected(): void
    {
        $id = $this->createEntry('history');

        $this->actingAs($this->userWithRole('editor'))
            ->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'explode', 'entries' => [$id]])
            ->assertStatus(422);
    }

    public function test_featuring_and_collection_settings_need_the_right_permission(): void
    {
        $author = $this->userWithRole('author');
        $id = $this->createEntry('history', ['created_by' => $author->id]);

        $this->actingAs($author)->patch($this->collectionUrl('history', "/{$id}/toggle-featured"))->assertForbidden();
        $this->actingAs($this->userWithRole('editor'))->patch($this->collectionUrl('history', '/frontend-comments'), ['allow_comments' => false])->assertForbidden();
        $this->actingAs($this->userWithRole('admin'))->patch($this->collectionUrl('history', '/frontend-comments'), ['allow_comments' => false])->assertRedirect();
    }

    public function test_categories_need_category_permissions(): void
    {
        $this->actingAs($this->userWithRole('author'))
            ->post($this->collectionUrl('history', '/categories'), ['name' => 'Talpur era'])
            ->assertForbidden();

        $this->actingAs($this->userWithRole('editor'))
            ->post($this->collectionUrl('history', '/categories'), ['name' => 'Talpur era']);

        expect(Category::where('name', 'Talpur era')->exists())->toBeTrue();
    }

    public function test_the_retired_page_builder_and_templates_are_gone(): void
    {
        // Decision F7 (3.7.1): the page builder, templates and dev pages were removed.
        $editor = $this->userWithRole('editor');
        $this->actingAs($editor)->post('/admin/pagebuilder/api/data', ['content' => []])->assertNotFound();
        $this->actingAs($editor)->get('/admin/appearance/templates')->assertNotFound();
        $this->actingAs($editor)->get('/admin/pagebuilder/test/content-manager/history/1')->assertNotFound();
    }

    public function test_the_collection_list_tells_the_ui_what_the_user_may_do(): void
    {
        $this->actingAs($this->userWithRole('contributor'))
            ->get($this->collectionUrl('history'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('abilities.create', true)
                ->where('abilities.publish', false)
                ->where('abilities.forceDelete', false));
    }

    /** 2.2.3 / 0.5.6: the list says per entry what the user may do, so it offers no refused actions. */
    public function test_the_list_marks_each_entry_with_what_the_user_may_do(): void
    {
        $author = $this->userWithRole('author');
        $mine = $this->createEntry('history', ['created_by' => $author->id, 'title' => 'Mine']);
        $theirs = $this->createEntry('history', ['created_by' => $this->userWithRole('author')->id, 'title' => 'Theirs']);

        $entries = collect($this->actingAs($author)->get($this->collectionUrl('history'))->viewData('page')['props']['entries'])->keyBy('id');

        expect($entries[$mine]['can'])->toBe(['update' => true, 'delete' => true])
            ->and($entries[$theirs]['can'])->toBe(['update' => false, 'delete' => false]);
    }
}
