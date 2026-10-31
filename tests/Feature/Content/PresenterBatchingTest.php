<?php

namespace Tests\Feature\Content;

use App\Models\ContentType;
use App\Models\Language;
use App\Models\TranslatableContent;
use App\Services\ContentManagerFrontendPresenter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.6 (M-14): a listing page loads translations, fields and languages once, not per entry.
 */
class PresenterBatchingTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_a_page_of_entries_is_presented_with_one_translations_query(): void
    {
        $contentType = $this->contentType('history');
        $sindhi = Language::withoutGlobalScopes()->firstOrCreate(['code' => 'sd'], ['name' => 'Sindhi', 'native_name' => 'سنڌي', 'locale' => 'sd_PK', 'is_active' => true, 'is_frontend_active' => true]);

        foreach (range(1, 5) as $n) {
            $id = $this->createEntry('history', ['title' => "Entry {$n}"]);
            TranslatableContent::create([
                'translatable_type' => $contentType->table_name,
                'translatable_id' => $id,
                'language_id' => $sindhi->id,
                'field_name' => 'title',
                'field_value' => "عنوان {$n}",
            ]);
        }

        $expected = DB::table($contentType->table_name)->orderBy('id')->get()
            ->map(fn ($row) => app(ContentManagerFrontendPresenter::class)->presentEntry($contentType, $row))
            ->all();

        $page = app(ContentManagerFrontendPresenter::class)
            ->presentPage($contentType, DB::table($contentType->table_name)->orderBy('id')->paginate(12));
        expect($page->items())->toBe($expected);

        // The same number of queries for a page of one entry as for a page of five
        expect($this->queriesToPresent($contentType, 5))->toBe($this->queriesToPresent($contentType, 1));
        expect($this->queriesToPresent($contentType, 5)['translatable_contents'])->toBe(1);
    }

    /**
     * @return array<string, int> queries per table while presenting one page of $perPage entries
     */
    private function queriesToPresent(ContentType $contentType, int $perPage): array
    {
        $page = DB::table($contentType->table_name)->orderBy('id')->paginate($perPage);

        DB::flushQueryLog();
        DB::enableQueryLog();
        app(ContentManagerFrontendPresenter::class)->presentPage($contentType, $page);
        $queries = collect(DB::getQueryLog())->pluck('query');
        DB::disableQueryLog();

        return collect(['translatable_contents', 'content_type_fields', 'languages'])
            ->mapWithKeys(fn ($table) => [$table => $queries->filter(fn ($q) => str_contains($q, "\"{$table}\""))->count()])
            ->all();
    }
}
