<?php

namespace Tests\Feature\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\EntryTransition;
use App\Models\Entries\Term;
use App\Models\Media;
use App\Models\MediaUsage;
use App\Services\Entries\EntryService;
use App\Services\Entries\PublishingService;
use App\Services\Entries\RevisionService;
use App\Services\Entries\SchemaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 3.2: creating, translating, publishing, revising, copying and deleting shared entries.
 */
class EntryServicesTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        foreach ([['sd', 'Sindhi', true, 1], ['en', 'English', false, 2], ['ur', 'Urdu', false, 3]] as [$code, $name, $default, $order]) {
            DB::table('languages')->insert([
                'code' => $code, 'locale' => $code, 'name' => $name, 'native_name' => $name, 'is_active' => true, 'is_frontend_active' => true,
                'is_frontend_default' => $default, 'is_default' => $default, 'sort_order' => $order, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    private function service(): EntryService
    {
        return app(EntryService::class);
    }

    public function test_creating_validates_splits_languages_and_writes_the_first_revision(): void
    {
        $author = $this->userWithRole('author');

        expect(fn () => $this->service()->create($this->contentType('history'), ['fields' => ['title' => '']], $author))
            ->toThrow(ValidationException::class);

        $entry = $this->service()->create($this->contentType('history'), [
            'fields' => ['title' => 'موهن جو دڙو', 'excerpt' => 'قديم شهر', 'featured_image' => 'media/dar.jpg'],
            'seo' => ['meta_title' => 'Mohenjo-daro'],
        ], $author);

        $sindhi = $entry->localization('sd');
        expect($entry->status)->toBe('draft')
            ->and($entry->author_id)->toBe($author->id)
            ->and($sindhi->title)->toBe('موهن جو دڙو')
            ->and($sindhi->slug)->toBe('موهن-جو-دڙو')               // Unicode slug, letters kept
            ->and($sindhi->data['excerpt'])->toBe('قديم شهر')         // translated field
            ->and($entry->data['featured_image'])->toBe('media/dar.jpg') // shared field
            ->and($sindhi->seo['meta_title'])->toBe('Mohenjo-daro')
            ->and($sindhi->search_text)->toContain('قديم شهر')
            ->and($entry->revisions()->count())->toBe(1)
            ->and($entry->current_revision_id)->not->toBeNull();

        // A second entry with the same title gets its own slug.
        $twin = $this->service()->create($this->contentType('history'), ['fields' => ['title' => 'موهن جو دڙو']], $author);
        expect($twin->localization('sd')->slug)->toBe('موهن-جو-دڙو-2');
    }

    public function test_other_languages_change_only_their_own_values(): void
    {
        $editor = $this->userWithRole('editor');
        $entry = $this->service()->create($this->contentType('history'), ['fields' => ['title' => 'ڀٽ شاهه', 'featured_image' => 'a.jpg']], $editor);

        $this->service()->update($entry, ['fields' => ['title' => 'Bhit Shah', 'featured_image' => 'b.jpg']], $editor, 'en');

        $entry->refresh();
        expect($entry->localization('en')->title)->toBe('Bhit Shah')
            ->and($entry->localization('en')->slug)->toBe('bhit-shah')
            ->and($entry->localization('en')->translated_by)->toBe($editor->id)
            ->and($entry->localization('sd')->title)->toBe('ڀٽ شاهه')
            ->and($entry->data['featured_image'])->toBe('a.jpg'); // shared values are edited in the base language
    }

    public function test_publishing_follows_the_workflow_and_keeps_dates(): void
    {
        $author = $this->userWithRole('author');
        $editor = $this->userWithRole('editor');
        $publishing = app(PublishingService::class);

        // Without publishing rights, "publish" sends the entry to review.
        $entry = $this->service()->create($this->contentType('history'), ['fields' => ['title' => 'Draft'], 'status' => 'published'], $author);
        expect($entry->status)->toBe('submitted')->and($entry->published_at)->toBeNull();

        $publishing->transition($entry, 'approved', $editor->id, 'Looks good');
        $publishing->transition($entry, 'published', $editor->id);
        $firstPublished = $entry->fresh()->first_published_at;
        expect($entry->fresh()->status)->toBe('published')->and($firstPublished)->not->toBeNull()
            ->and(Entry::publiclyVisible()->count())->toBe(1);

        // Unpublish and republish: the dates stay.
        $publishing->transition($entry, 'draft', $editor->id);
        $publishing->transition($entry->fresh(), 'published', $editor->id);
        expect($entry->fresh()->first_published_at->equalTo($firstPublished))->toBeTrue();

        // A move the workflow doesn't allow is refused.
        expect(fn () => $publishing->transition($entry->fresh(), 'approved', $editor->id))->toThrow(ValidationException::class);
        expect(EntryTransition::where('entry_id', $entry->id)->where('to_status', 'approved')->value('comment'))->toBe('Looks good');
    }

    public function test_a_future_date_schedules_and_the_entry_appears_on_time(): void
    {
        $editor = $this->userWithRole('editor');
        $entry = $this->service()->create($this->contentType('history'), [
            'fields' => ['title' => 'Later'], 'status' => 'published', 'published_at' => now()->addHour()->toDateTimeString(),
        ], $editor, true);

        expect($entry->status)->toBe('scheduled')->and(Entry::publiclyVisible()->count())->toBe(0);

        $this->travel(2)->hours();
        expect(Entry::publiclyVisible()->count())->toBe(1); // visible on its date, before the command runs

        $this->artisan('entries:publish-scheduled')->assertSuccessful();
        expect($entry->fresh()->status)->toBe('published');
    }

    public function test_revisions_compare_and_restore_without_changing_history(): void
    {
        $editor = $this->userWithRole('editor');
        $entry = $this->service()->create($this->contentType('history'), ['fields' => ['title' => 'First title']], $editor);
        $this->service()->update($entry, ['fields' => ['title' => 'Second title']], $editor);

        $revisions = app(RevisionService::class);
        [$second, $first] = $entry->revisions()->get()->all();
        $changes = collect($revisions->compare($first, $second));
        expect($changes->firstWhere('field', 'title'))->toMatchArray(['scope' => 'sd', 'before' => 'First title', 'after' => 'Second title']);

        $revisions->restore($entry, $first, $editor->id);
        expect($entry->fresh()->localization('sd')->title)->toBe('First title')
            ->and($entry->revisions()->count())->toBe(3);
    }

    public function test_copies_terms_media_and_deleting_for_good(): void
    {
        $editor = $this->userWithRole('editor');
        $history = $this->contentType('history');
        $category = Term::create(['kind' => 'category', 'slug' => 'ancient', 'name' => 'Ancient', 'content_type_id' => $history->id]);
        $foreign = Term::create(['kind' => 'category', 'slug' => 'food', 'name' => 'Food', 'content_type_id' => $this->contentType('culture')->id]);
        $media = Media::create(['uuid' => (string) \Illuminate\Support\Str::uuid(), 'name' => 'dar', 'original_name' => 'dar.jpg', 'extension' => 'jpg', 'file_name' => 'dar.jpg', 'mime_type' => 'image/jpeg', 'disk' => 'public', 'storage_disk' => 'public', 'path' => 'media/dar.jpg', 'size' => 10, 'collection_name' => 'default', 'manipulations' => [], 'custom_properties' => [], 'generated_conversions' => [], 'responsive_images' => []]);

        // A category from another content type is refused.
        expect(fn () => $this->service()->create($history, ['fields' => ['title' => 'X'], 'categories' => [$foreign->id]], $editor))->toThrow(ValidationException::class);

        $entry = $this->service()->create($history, ['fields' => ['title' => 'Mohenjo-daro', 'featured_image' => 'https://example.test/media/dar.jpg'], 'categories' => [$category->id]], $editor);
        expect(MediaUsage::where('media_id', $media->id)->count())->toBe(1);

        $copy = $this->service()->duplicate($entry, $editor);
        expect($copy->status)->toBe('draft')
            ->and($copy->localization('sd')->title)->toBe('Mohenjo-daro (copy)')
            ->and($copy->terms->pluck('id')->all())->toBe([$category->id]);

        $this->service()->delete($entry, $editor);
        expect(Entry::count())->toBe(1)->and(Entry::withTrashed()->count())->toBe(2);
        $this->service()->restore($entry, $editor);
        $this->service()->forceDelete($entry->fresh());
        expect(Entry::withTrashed()->count())->toBe(1)
            ->and(MediaUsage::where('usable_id', $entry->id)->count())->toBe(0)
            ->and(DB::table('entry_localizations')->where('entry_id', $entry->id)->count())->toBe(0);
    }

    public function test_field_changes_are_data_changes(): void
    {
        $editor = $this->userWithRole('editor');
        $history = $this->contentType('history');
        $one = $this->service()->create($history, ['fields' => ['title' => 'One', 'featured_image' => '12']], $editor);
        $this->service()->create($history, ['fields' => ['title' => 'Two', 'featured_image' => 'not a number']], $editor);

        $schema = app(SchemaService::class);
        $preview = $schema->convertType($history, 'featured_image', 'number');
        expect($preview['converted'])->toBe(1)->and($preview['failures'])->toHaveCount(1)
            ->and($one->fresh()->data['featured_image'])->toBe('12'); // dry run changed nothing

        expect($schema->renameKey($history, 'featured_image', 'cover'))->toBe(2)
            ->and($one->fresh()->data)->toHaveKey('cover')->not->toHaveKey('featured_image');

        expect($schema->removeKey($history, 'cover'))->toBe(0)
            ->and($one->fresh()->data)->toHaveKey('cover');
    }
}
