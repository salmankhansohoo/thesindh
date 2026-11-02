<?php

namespace Tests\Feature;

use App\Models\Language;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.2 (U-01): URLs whose page was never built send people to the screen that does the job.
 */
class RedirectedScreensTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_old_screens_lead_to_working_ones(): void
    {
        $this->seedCms();
        $admin = $this->userWithRole('super-admin');
        $type = $this->contentType('history');
        $language = Language::withoutGlobalScopes()->firstOrCreate(['code' => 'sd'], ['name' => 'Sindhi', 'native_name' => 'سنڌي', 'locale' => 'sd_PK', 'is_active' => true]);

        $expected = [
            '/admin/content-manager/collection/api::history/categories/create' => route('admin.content-manager.categories.index', 'history'),
            '/admin/content-manager/collection/api::history/tags/create' => route('admin.content-manager.tags.index', 'history'),
            '/admin/languages/create' => route('admin.languages.index'),
            "/admin/languages/{$language->id}/edit" => route('admin.languages.index'),
            '/admin/content-types/create' => route('admin.content-types.index'),
            "/admin/content-types/{$type->id}/edit" => route('admin.content-types.show', $type),
            "/admin/content-types/{$type->id}/layout/edit" => route('admin.content-types.show', $type->id),
            '/admin/translations/content_history/1' => route('admin.translations.model', 'content_history'),
            '/admin/categories' => route('admin.content-manager.index'),
            '/admin/tags/create' => route('admin.content-manager.index'),
        ];

        foreach ($expected as $from => $to) {
            $this->actingAs($admin)->get($from)->assertRedirect($to);
        }
    }
}
