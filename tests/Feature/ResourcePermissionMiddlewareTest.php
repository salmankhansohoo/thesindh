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

        // Create a basic admin user for foreign key constraints
        $adminUser = \App\Models\User::factory()->create(['id' => 1]);

        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        // Ensure the default content types exist for testing
        $this->artisan('db:seed', ['--class' => 'DefaultContentTypesSeeder']);
    }

    public function test_resource_permission_middleware_allows_authorized_user()
    {
        $user = User::factory()->create();
        $editorRole = CmsRole::where('slug', 'editor')->first();
        $user->assignRole($editorRole);

        // Editor role should have view-posts permission
        $this->actingAs($user)
            ->get(route('admin.content-manager.index', 'posts'))
            ->assertStatus(200);
    }

    public function test_resource_permission_middleware_blocks_unauthorized_user()
    {
        $user = User::factory()->create();
        // User with no roles/permissions

        $this->actingAs($user)
            ->get(route('admin.content-manager.index', 'posts'))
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
            ->assertStatus(200); // JsonResponse returns 200, not redirect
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
            ->get(route('admin.content-manager.collection.create', 'history'))
            ->assertStatus(200);
    }

    public function test_super_admin_has_access_to_everything()
    {
        $user = User::factory()->create();
        $superAdminRole = CmsRole::where('slug', 'super-admin')->first();
        $user->assignRole($superAdminRole);

        // Super admin should access any resource
        $this->actingAs($user)
            ->get(route('admin.content-manager.index', 'posts'))
            ->assertStatus(200);

        $this->actingAs($user)
            ->get('/admin/media')
            ->assertStatus(200);

        $this->actingAs($user)
            ->get(route('admin.content-manager.index', 'pages'))
            ->assertStatus(200);
    }
}
