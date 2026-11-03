<?php

namespace Tests\Feature\Entries;

use App\Services\Entries\EntryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 3.5: with shared entries, a public page shows the visitor's language, and the base
 * language where a field isn't translated.
 */
class SharedPublicLanguageTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_pages_show_the_visitors_language_with_the_base_as_fallback(): void
    {
        $this->seedCms();
        $this->withoutVite();
        config(['cms.shared_entries' => true]);
        foreach ([['sd', true, 1], ['en', false, 2]] as [$code, $default, $order]) {
            DB::table('languages')->insert(['code' => $code, 'locale' => $code, 'name' => $code, 'native_name' => $code, 'is_active' => true, 'is_frontend_active' => true,
                'is_frontend_default' => $default, 'is_default' => $default, 'sort_order' => $order, 'created_at' => now(), 'updated_at' => now()]);
        }

        app(EntryService::class)->create($this->contentType('history'), [
            'fields' => ['title' => 'موهن جو دڙو', 'excerpt' => 'مئلن جو دڙو'],
            'slug' => 'mohenjo-daro',
            'status' => 'published',
            'translations' => ['en' => ['fields' => ['title' => 'Mohenjo-daro']]],
        ], $this->userWithRole('editor'), true);

        $this->get('/history/mohenjo-daro')->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('entry.data.title', 'موهن جو دڙو'));

        $this->withSession(['frontend_locale' => 'en'])->get('/history/mohenjo-daro')->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('entry.data.title', 'Mohenjo-daro')        // translated
                ->where('entry.data.excerpt', 'مئلن جو دڙو'));     // not translated: the base language
    }
}
