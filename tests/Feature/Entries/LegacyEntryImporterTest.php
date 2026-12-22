<?php

namespace Tests\Feature\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\EntryLocalization;
use App\Models\Entries\Term;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 3.3.1: cms:migrate-entries copies the old content_* rows, with their translations,
 * categories, tags and comments, into the shared entries; the dry run changes nothing and a second
 * run copies nothing twice.
 */
class LegacyEntryImporterTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_old_rows_are_copied_once_with_everything_attached(): void
    {
        $this->seedCms();
        foreach ([['sd', true, 1], ['en', false, 2]] as [$code, $default, $order]) {
            DB::table('languages')->insert(['code' => $code, 'locale' => $code, 'name' => $code, 'native_name' => $code, 'is_active' => true, 'is_frontend_active' => true,
                'is_frontend_default' => $default, 'is_default' => $default, 'sort_order' => $order, 'created_at' => now(), 'updated_at' => now()]);
        }
        $history = $this->contentType('history');
        $author = $this->userWithRole('author');

        $live = $this->createEntry('history', ['title' => 'ڀٽ شاهه', 'slug' => 'bhit-shah', 'created_by' => $author->id, 'seo_settings' => json_encode(['meta_title' => 'Bhit Shah']), 'comments_override' => 'hide', 'view_count' => 7]);
        $later = $this->createEntry('history', ['title' => 'Later', 'published_at' => now()->addDay()]);
        $trashed = $this->createEntry('history', ['title' => 'Old', 'status' => 'trash']);

        DB::table('translatable_contents')->insert([
            'translatable_type' => $history->table_name, 'translatable_id' => $live, 'language_id' => DB::table('languages')->where('code', 'en')->value('id'),
            'field_name' => 'title', 'field_value' => 'Bhit Shah', 'is_ai_translated' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $categoryId = DB::table('categories')->insertGetId(['name' => 'Sufi', 'slug' => 'sufi', 'content_type' => 'history', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('content_categories')->insert(['category_id' => $categoryId, 'categorizable_type' => 'App\\Models\\ContentManager', 'categorizable_id' => $live, 'content_type' => 'history', 'created_at' => now(), 'updated_at' => now()]);
        $commentId = DB::table('comments')->insertGetId(['content_type_id' => $history->id, 'entry_id' => $live, 'author_name' => 'A', 'body' => 'Nice', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()]);

        // The dry run reports but saves nothing.
        Artisan::call('cms:migrate-entries', ['--dry-run' => true]);
        expect(Artisan::output())->toContain('Dry run')
            ->and(Entry::withTrashed()->count())->toBe(0)
            ->and(Term::withTrashed()->where('legacy_id', $categoryId)->exists())->toBeFalse();

        $this->artisan('cms:migrate-entries')->assertSuccessful();

        $entry = Entry::where('legacy_id', $live)->firstOrFail();
        expect($entry->status)->toBe('published')
            ->and($entry->author_id)->toBe($author->id)
            ->and($entry->comments_enabled)->toBeFalse()
            ->and($entry->view_count)->toBe(7)
            ->and($entry->localization('sd')->slug)->toBe('bhit-shah')            // old URLs keep their slug
            ->and($entry->localization('sd')->seo['meta_title'])->toBe('Bhit Shah')
            ->and($entry->localization('en')->title)->toBe('Bhit Shah')
            ->and($entry->localization('en')->is_machine_translated)->toBeTrue()
            ->and($entry->terms->pluck('slug')->all())->toBe(['sufi'])
            ->and($entry->revisions()->count())->toBe(1)
            ->and(DB::table('comments')->where('id', $commentId)->value('shared_entry_id'))->toBe($entry->id);

        expect(Entry::where('legacy_id', $later)->value('status'))->toBe('scheduled')
            ->and(Entry::onlyTrashed()->where('legacy_id', $trashed)->exists())->toBeTrue()
            ->and(Entry::publiclyVisible()->count())->toBe(1);

        // Running again copies nothing twice.
        $this->artisan('cms:migrate-entries')->assertSuccessful();
        expect(Entry::withTrashed()->count())->toBe(3)
            ->and(Term::withTrashed()->where('legacy_id', $categoryId)->count())->toBe(1);

        // The old rows are untouched.
        expect(DB::table($history->table_name)->count())->toBe(3);
    }

    public function test_the_copy_is_verified_and_old_urls_are_mapped(): void
    {
        $this->seedCms();
        \Illuminate\Support\Facades\Storage::fake('local');
        $first = $this->createEntry('history', ['title' => 'Kot Diji', 'slug' => 'kot-diji']);
        $this->createEntry('history', ['title' => 'Draft one', 'status' => 'draft']);
        $this->artisan('cms:migrate-entries')->assertSuccessful();

        $this->artisan('cms:verify-entries')->expectsOutputToContain('Everything matches.')->assertSuccessful();
        $files = \Illuminate\Support\Facades\Storage::disk('local')->files('reports');
        $csv = \Illuminate\Support\Facades\Storage::disk('local')->get($files[0]);
        expect($csv)->toContain('/history/kot-diji')->toContain(',"no"');

        // A changed value is reported and the command fails.
        $entry = Entry::where('legacy_id', $first)->firstOrFail();
        $localization = $entry->localization('en') ?? $entry->localizations()->first();
        $localization->update(['data' => ['title' => 'Something else']]);
        $this->artisan('cms:verify-entries')->expectsOutputToContain('field title')->assertFailed();
    }

    public function test_links_between_articles_follow_the_copies(): void
    {
        $this->seedCms();
        // Both have old id 1, so at least one copy gets another id.
        $old = ['culture' => $this->createEntry('culture', ['title' => 'Ajrak']), 'history' => $this->createEntry('history', ['title' => 'Amri'])];
        $links = implode(' ', array_map(fn (string $type, int $id) => "<a href=\"/x\" data-entry-type=\"{$type}\" data-entry-id=\"{$id}\">{$type}</a>", array_keys($old), $old));
        $this->createEntry('history', ['title' => 'Links', 'slug' => 'links', 'description' => "<p>{$links}</p>"]);

        $this->artisan('cms:migrate-entries')->assertSuccessful();

        $copies = array_map(fn (string $type) => Entry::ofType($type)->where('legacy_id', $old[$type])->firstOrFail()->id, ['culture' => 'culture', 'history' => 'history']);
        $description = EntryLocalization::where('slug', 'links')->firstOrFail()->data['description'];

        expect($copies)->not->toBe($old)
            ->and($description)->toContain("data-entry-type=\"culture\" data-entry-id=\"{$copies['culture']}\"")
            ->toContain("data-entry-type=\"history\" data-entry-id=\"{$copies['history']}\"");
    }
}
