<?php

namespace Tests\Feature;

use App\Models\CmsRole;
use App\Models\Language;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        foreach (Permission::active()->get() as $permission) {
            Gate::define($permission->slug, fn (User $user) => $user->hasPermission($permission->slug));
        }

        // User #1 is treated as super admin, so keep test actors off that id.
        User::factory()->create();
    }

    private function userWithRole(string $slug): User
    {
        $user = User::factory()->create();
        $user->assignRole(CmsRole::where('slug', $slug)->firstOrFail());

        return $user;
    }

    public function test_editor_cannot_reach_admin_only_areas(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->get('/admin/language-files')->assertForbidden();
        $this->actingAs($editor)->post('/admin/language-files/sync-keys', [])->assertForbidden();
        $this->actingAs($editor)->post('/admin/ai-translations/settings', [])->assertForbidden();
        $this->actingAs($editor)->get('/admin/chat')->assertForbidden();
        $this->actingAs($editor)->get('/admin/cms-roles')->assertForbidden();
        $this->actingAs($editor)->get('/admin/media-settings')->assertForbidden();
        // Managing Editors translate (roles plan §6), so the translations screen is theirs too.
        $this->actingAs($editor)->get('/admin/translations')->assertOk();
    }

    public function test_editor_cannot_grant_their_role_new_permissions(): void
    {
        $editor = $this->userWithRole('editor');
        $role = CmsRole::where('slug', 'editor')->firstOrFail();

        $this->actingAs($editor)->put("/admin/cms-roles/{$role->id}", [
            'name' => $role->name,
            'permissions' => Permission::pluck('slug')->all(),
        ])->assertForbidden();

        expect($role->fresh()->permissions()->where('slug', 'manage-roles')->exists())->toBeFalse();
    }

    public function test_admin_cannot_grant_permissions_they_do_not_hold(): void
    {
        $admin = $this->userWithRole('admin');
        $role = CmsRole::where('slug', 'editor')->firstOrFail();

        $this->actingAs($admin)->put("/admin/cms-roles/{$role->id}", [
            'name' => $role->name,
            // Backups and database updates are Super Admin only (roles plan §6).
            'permissions' => ['system.manage'],
        ])->assertForbidden();
    }

    public function test_language_file_paths_cannot_escape_the_lang_directory(): void
    {
        $admin = $this->userWithRole('super-admin');
        $language = Language::create(['name' => 'English', 'native_name' => 'English', 'code' => 'en', 'locale' => 'en_US', 'is_active' => true]);

        $this->actingAs($admin)->post('/admin/language-files/sync-keys', [
            'source_language' => $language->code,
            'target_languages' => [$language->code],
            'type' => 'php',
            'filename' => '../../../storage/app/evil.svg',
        ])->assertStatus(422);
    }

    public function test_svg_media_is_served_with_a_sandboxing_policy(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('personalisation/logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

        $response = $this->get('/storage/personalisation/logo.svg');

        $response->assertOk();
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        expect($response->headers->get('Content-Security-Policy'))->toContain('sandbox');
    }
}
