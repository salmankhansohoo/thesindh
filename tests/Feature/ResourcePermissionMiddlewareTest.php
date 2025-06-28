<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\CmsRole;
use App\Models\Permission;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResourcePermissionMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);
    }

    public function test_resource_permission_middleware_allows_authorized_user()
    {
        $user = User::factory()->create();
        $editorRole = CmsRole::where('slug', 'editor')->first();
        $user->assignRole($editorRole);

        // Editor role should have view-posts permission
        $this->actingAs($user)
            ->get('/admin/posts')
            ->assertStatus(200);
    }

    public function test_resource_permission_middleware_blocks_unauthorized_user()
    {
        $user = User::factory()->create();
        // User with no roles/permissions

        $this->actingAs($user)
            ->get('/admin/posts')
            ->assertStatus(403);
    }

    public function test_advanced_middleware_maps_custom_actions()
    {
        $user = User::factory()->create();

        // Give specific upload permission for media
        $uploadPermission = Permission::where('slug', 'upload-media')->first();
        $user->givePermissionTo($uploadPermission);

        // Should be able to access storeFolder action which maps to upload-media
        $this->actingAs($user)
            ->post('/admin/media/folder', [
                'name' => 'Test Folder',
                'parent_id' => null,
            ])
            ->assertRedirect(); // Success redirect, not 403
    }

    public function test_resource_controller_base_class_works()
    {
        $user = User::factory()->create();
        $adminRole = CmsRole::where('slug', 'admin')->first();
        $user->assignRole($adminRole);

        // Admin should have access to media management
        $this->actingAs($user)
            ->get('/admin/media')
            ->assertStatus(200);
    }

    public function test_permission_inheritance_through_roles()
    {
        $user = User::factory()->create();
        $editorRole = CmsRole::where('slug', 'editor')->first();
        $user->assignRole($editorRole);

        // Editor should have create-posts through role
        $this->assertTrue($user->hasPermission('create-posts'));

        // Should be able to access create action
        $this->actingAs($user)
            ->get('/admin/posts/create')
            ->assertStatus(200);
    }

    public function test_super_admin_has_access_to_everything()
    {
        $user = User::factory()->create();
        $superAdminRole = CmsRole::where('slug', 'super-admin')->first();
        $user->assignRole($superAdminRole);

        // Super admin should access any resource
        $this->actingAs($user)
            ->get('/admin/posts')
            ->assertStatus(200);

        $this->actingAs($user)
            ->get('/admin/media')
            ->assertStatus(200);

        $this->actingAs($user)
            ->get('/admin/pages')
            ->assertStatus(200);
    }
}
