<?php

namespace Tests\Feature;

use App\Models\CmsRole;
use App\Models\Font;
use App\Models\Language;
use App\Models\Permission;
use App\Models\User;
use App\Services\FontService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LanguageFontSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        foreach (Permission::active()->get() as $permission) {
            Gate::define($permission->slug, fn (User $user) => $user->hasPermission($permission->slug));
        }
    }

    private function admin(): User
    {
        $user = User::factory()->create();
        $user->assignRole(CmsRole::where('slug', 'super-admin')->firstOrFail());

        return $user;
    }

    private function sindhi(): Language
    {
        return Language::create([
            'name' => 'Sindhi', 'native_name' => 'سنڌي', 'code' => 'sd', 'locale' => 'sd_PK',
            'is_rtl' => true, 'is_active' => true, 'is_frontend_active' => true, 'is_frontend_default' => true,
        ]);
    }

    private function font(string $family): Font
    {
        return Font::create([
            'name' => str($family)->slug(), 'display_name' => $family, 'family_name' => $family,
            'type' => 'local', 'file_path' => str($family)->slug().'.ttf', 'is_active' => true, 'is_rtl' => true, 'sort_order' => 0,
        ]);
    }

    public function test_body_heading_and_ui_fonts_are_saved_by_id(): void
    {
        $language = $this->sindhi();
        $body = $this->font('Sarem M Azam');
        $heading = $this->font('Sarem Hasnain');

        $this->actingAs($this->admin())
            ->put(route('admin.languages.font-settings.update', $language), [
                'body_font_id' => $body->id,
                'heading_font_id' => $heading->id,
                'ui_font_id' => $body->id,
            ])
            ->assertRedirect();

        $language->refresh();
        expect($language->body_font_id)->toBe($body->id)
            ->and($language->heading_font_id)->toBe($heading->id)
            ->and($language->ui_font_id)->toBe($body->id);
    }

    public function test_unknown_or_inactive_fonts_are_rejected(): void
    {
        $language = $this->sindhi();
        $inactive = tap($this->font('Retired'))->update(['is_active' => false]);

        $this->actingAs($this->admin())
            ->put(route('admin.languages.font-settings.update', $language), ['body_font_id' => $inactive->id, 'heading_font_id' => 99999])
            ->assertSessionHasErrors(['body_font_id', 'heading_font_id']);
    }

    public function test_choosing_default_clears_a_saved_font(): void
    {
        $language = $this->sindhi();
        $language->update(['ui_font_id' => $this->font('Sarem Hasnain')->id]);

        $this->actingAs($this->admin())
            ->put(route('admin.languages.font-settings.update', $language), ['body_font_id' => null, 'heading_font_id' => null, 'ui_font_id' => null])
            ->assertRedirect();

        expect($language->refresh()->ui_font_id)->toBeNull();
    }

    public function test_languages_page_sends_saved_fonts_so_the_modal_can_preselect_them(): void
    {
        $language = $this->sindhi();
        $font = $this->font('Sarem M Azam');
        $language->update(['body_font_id' => $font->id, 'ui_font_id' => $font->id]);

        $this->actingAs($this->admin())
            ->get(route('admin.languages.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Languages/Index')
                ->where('languages.0.body_font_id', $font->id)
                ->where('languages.0.ui_font_id', $font->id)
                ->where('availableFonts.0.family_name', 'Sarem M Azam')
            );
    }

    public function test_stylesheet_declares_only_used_fonts_and_per_language_variables(): void
    {
        $language = $this->sindhi();
        $used = $this->font('Sarem Hasnain');
        $this->font('Unused Face');
        $language->update(['heading_font_id' => $used->id]);

        $css = app(FontService::class)->stylesheet();

        expect($css)->toContain("font-family: 'Sarem Hasnain'")
            ->toContain('font-display: swap')
            ->toContain(".lang-sd {\n  --font-heading: 'Sarem Hasnain', serif;")
            ->not->toContain('Unused Face')
            ->not->toContain('[dir="rtl"]');
    }

    public function test_saving_fonts_changes_the_stylesheet_version(): void
    {
        $language = $this->sindhi();
        $fonts = app(FontService::class);
        $before = $fonts->version();

        $language->update(['body_font_id' => $this->font('Sarem M Azam')->id]);

        expect($fonts->version())->not->toBe($before);
        $this->get(route('fonts.css', ['v' => $fonts->version()]))
            ->assertOk()
            ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public');
    }
}
