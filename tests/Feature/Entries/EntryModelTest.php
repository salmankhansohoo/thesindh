<?php

namespace Tests\Feature\Entries;

use App\Models\CmsRole;
use App\Models\Entries\Entry;
use App\Models\Entries\EntryAssignment;
use App\Models\Entries\EntryRevision;
use App\Models\Entries\Term;
use App\Models\ModuleAllocation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 3.1.4: the shared entry models and the rules their scopes carry.
 */
class EntryModelTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    private function makeEntry(string $type = 'history', array $attributes = []): Entry
    {
        $contentType = $this->contentType($type);
        $entry = Entry::create(['content_type_id' => $contentType->id, 'status' => 'draft', ...$attributes]);
        $entry->localizations()->create(['content_type_id' => $contentType->id, 'locale' => 'sd', 'slug' => 'entry-'.$entry->id, 'title' => 'Entry '.$entry->id]);

        return $entry;
    }

    public function test_entries_get_a_uuid_localisations_and_revisions(): void
    {
        $entry = $this->makeEntry();
        $revision = EntryRevision::create(['entry_id' => $entry->id, 'number' => 1, 'status_at_save' => 'draft', 'data' => ['a' => 1]]);
        $entry->update(['current_revision_id' => $revision->id]);

        expect($entry->uuid)->toBeString()->toHaveLength(36)
            ->and($entry->fresh()->localization('sd')->title)->toBe('Entry '.$entry->id)
            ->and($entry->fresh()->currentRevision->number)->toBe(1)
            ->and(Entry::ofType('history')->count())->toBe(1)
            ->and(Entry::ofType('culture')->count())->toBe(0);

        // Deleting for good removes its localisations and revisions too.
        $entry->forceDelete();
        expect(EntryRevision::count())->toBe(0);
    }

    public function test_the_public_sees_only_published_current_entries_by_visible_authors(): void
    {
        $author = User::factory()->create();
        $hidden = User::factory()->create(['account_status' => 'suspended', 'suspended_content_visibility' => 'hidden']);

        $published = $this->makeEntry('history', ['status' => 'published', 'published_at' => now()->subDay(), 'author_id' => $author->id]);
        $this->makeEntry('history', ['status' => 'published', 'published_at' => now()->addDay(), 'author_id' => $author->id]);
        $this->makeEntry('history', ['status' => 'draft', 'author_id' => $author->id]);
        $this->makeEntry('history', ['status' => 'published', 'published_at' => now()->subDay(), 'author_id' => $hidden->id]);
        $trashed = $this->makeEntry('history', ['status' => 'published', 'published_at' => now()->subDay(), 'author_id' => $author->id]);
        $trashed->delete();
        Cache::forget('users.hidden_content_author_ids');

        expect(Entry::publiclyVisible()->pluck('id')->all())->toBe([$published->id])
            ->and($published->isPubliclyVisible())->toBeTrue()
            ->and($trashed->isPubliclyVisible())->toBeFalse();
    }

    public function test_admins_see_entries_by_allocation_ownership_and_assignment(): void
    {
        $author = $this->userWithRole('author');
        $other = $this->userWithRole('author');
        $own = $this->makeEntry('history', ['author_id' => $author->id]);
        $theirs = $this->makeEntry('history', ['author_id' => $other->id]);
        $culture = $this->makeEntry('culture', ['author_id' => $other->id]);

        // Authors see their own entries only.
        expect(Entry::visibleTo($author)->pluck('id')->all())->toBe([$own->id]);

        // A Managing Editor sees everything; a Section Editor only their allocated types.
        expect(Entry::visibleTo($this->userWithRole('editor'))->count())->toBe(3);
        $sectionEditor = CmsRole::where('slug', 'section-editor')->firstOrFail();
        ModuleAllocation::create(['subject_type' => 'role', 'subject_id' => $sectionEditor->id, 'module' => 'content', 'content_type_id' => $this->contentType('culture')->id, 'effect' => 'allow']);
        expect(Entry::visibleTo($this->userWithRole('section-editor'))->pluck('id')->all())->toBe([$culture->id]);

        // Someone who may edit assigned entries sees their own and the ones assigned to them.
        $assignedRole = CmsRole::create(['name' => 'Assigned writer', 'slug' => 'assigned-writer', 'is_active' => true]);
        $assignedRole->permissions()->sync(\Illuminate\Support\Facades\DB::table('permissions')->whereIn('slug', ['content.view', 'content.edit_assigned'])->pluck('id'));
        $writer = User::factory()->create();
        $writer->assignRole($assignedRole);
        EntryAssignment::create(['entry_id' => $theirs->id, 'user_id' => $writer->id, 'role' => 'author']);
        expect(Entry::visibleTo($writer)->pluck('id')->all())->toBe([$theirs->id]);
    }

    public function test_terms_belong_to_a_type_or_to_every_type(): void
    {
        $history = $this->contentType('history');
        Term::create(['kind' => 'category', 'slug' => 'mughal-era', 'name' => 'Mughal era', 'content_type_id' => $history->id]);
        Term::create(['kind' => 'category', 'slug' => 'mughal-era', 'name' => 'Mughal era', 'content_type_id' => $this->contentType('culture')->id]);
        $global = Term::create(['kind' => 'tag', 'slug' => 'sindh', 'name' => 'Sindh', 'translations' => ['sd' => ['name' => 'سنڌ']]]);

        expect(Term::forType($history)->count())->toBe(2)
            ->and($global->nameIn('sd'))->toBe('سنڌ')
            ->and($global->nameIn('en'))->toBe('Sindh');

        $entry = $this->makeEntry();
        $entry->terms()->attach($global->id, ['order' => 0]);
        expect($entry->terms()->pluck('slug')->all())->toBe(['sindh']);

        // The same slug twice in one scope is refused.
        expect(fn () => Term::create(['kind' => 'tag', 'slug' => 'sindh', 'name' => 'Sindh again']))->toThrow(\Illuminate\Database\QueryException::class);
    }
}
