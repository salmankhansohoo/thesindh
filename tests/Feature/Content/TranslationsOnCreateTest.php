<?php

namespace Tests\Feature\Content;

use App\Models\Language;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-11): translations sent with an entry's first save are kept, as on update.
 */
class TranslationsOnCreateTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_translations_sent_on_create_are_saved(): void
    {
        $this->seedCms();
        Language::withoutGlobalScopes()->firstOrCreate(['code' => 'en'], ['name' => 'English', 'native_name' => 'English', 'locale' => 'en_GB', 'is_active' => true, 'is_frontend_active' => true, 'is_frontend_default' => true]);
        $sindhi = Language::withoutGlobalScopes()->firstOrCreate(['code' => 'sd'], ['name' => 'Sindhi', 'native_name' => 'سنڌي', 'locale' => 'sd_PK', 'is_active' => true, 'is_frontend_active' => true]);
        $table = $this->contentType('history')->table_name;

        $this->actingAs($this->userWithRole('editor'))
            ->post($this->collectionUrl('history'), [
                'status' => 'draft',
                'title' => 'Ranikot Fort',
                'locale_translations' => ['sd' => ['title' => 'رني ڪوٽ']],
            ])
            ->assertRedirect();

        $id = DB::table($table)->where('title', 'Ranikot Fort')->value('id');

        expect(DB::table('translatable_contents')
            ->where('translatable_type', $table)
            ->where('translatable_id', $id)
            ->where('language_id', $sindhi->id)
            ->where('field_name', 'title')
            ->value('field_value'))->toBe('رني ڪوٽ');
    }
}
