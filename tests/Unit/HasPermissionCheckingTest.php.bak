<?php

namespace Tests\Unit;

use App\Models\CmsRole;
use App\Models\Permission;
use App\Models\User;
use App\Traits\HasPermissionChecking;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class HasPermissionCheckingTest extends TestCase
{
    use RefreshDatabase;

    protected $testController;
    protected $user;
    protected $resourceName = 'test-resources';

    protected function setUp(): void
    {
        parent::setUp();

        // Create a user
        $this->user = User::factory()->create();

        // Create permissions
        Permission::create([
            'name' => 'View Test Resources',
            'slug' => 'view-' . $this->resourceName,
            'is_active' => true,
            'description' => 'View test resources'
        ]);

        Permission::create([
            'name' => 'Edit Test Resources',
            'slug' => 'edit-' . $this->resourceName,
            'is_active' => true,
            'description' => 'Edit test resources'
        ]);

        // Create a test controller using the trait
        $this->testController = new class($this->resourceName) {
            use HasPermissionChecking;

            protected string $permissionResourceName;

            public function __construct($resourceName)
            {
                $this->permissionResourceName = $resourceName;
            }
        };
    }

    public function test_checkPermission_single_permission()
    {
        // Login user and grant permission
        Auth::login($this->user);
        $permission = Permission::where('slug', 'view-' . $this->resourceName)->first();
        $this->user->givePermissionTo($permission);

        // Should pass without exception
        try {
            $this->testController->checkPermission('view');
            $this->assertTrue(true);
        } catch (\Exception $e) {
            $this->fail('checkPermission threw an exception for a single allowed permission: ' . $e->getMessage());
        }

        // Should throw exception for a non-granted permission
        try {
            $this->testController->checkPermission('edit');
            $this->fail('checkPermission did not throw an exception for a denied permission');
        } catch (HttpException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }
    }

    public function test_checkPermission_multiple_permissions_any()
    {
        Auth::login($this->user);

        // Test with only the first permission granted
        $permission = Permission::where('slug', 'view-' . $this->resourceName)->first();
        $this->user->givePermissionTo($permission);

        try {
            $this->testController->checkPermission(['view', 'edit']);
            $this->assertTrue(true, 'User passed with at least one permission (view) granted');
        } catch (\Exception $e) {
            $this->fail('checkPermission threw an exception when at least one permission was granted: ' . $e->getMessage());
        }

        // Test with only the second permission granted
        $this->user->revokePermissionTo($permission);
        $permission = Permission::where('slug', 'edit-' . $this->resourceName)->first();
        $this->user->givePermissionTo($permission);

        try {
            $this->testController->checkPermission(['view', 'edit']);
            $this->assertTrue(true, 'User passed with at least one permission (edit) granted');
        } catch (\Exception $e) {
            $this->fail('checkPermission threw an exception when at least one permission was granted: ' . $e->getMessage());
        }

        // Test with no permissions granted
        $this->user->revokePermissionTo($permission);

        try {
            $this->testController->checkPermission(['view', 'edit']);
            $this->fail('checkPermission did not throw an exception when no permissions were granted');
        } catch (HttpException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }
    }

    public function test_checkPermission_multiple_permissions_with_role()
    {
        Auth::login($this->user);

        // Create a role with permission
        $role = CmsRole::create([
            'name' => 'Test Editor',
            'slug' => 'test-editor',
            'is_active' => true
        ]);

        $permission = Permission::where('slug', 'edit-' . $this->resourceName)->first();
        $role->permissions()->attach($permission);

        // Assign role to user
        $this->user->assignRole($role);

        try {
            $this->testController->checkPermission(['view', 'edit']);
            $this->assertTrue(true, 'User passed with permission from role');
        } catch (\Exception $e) {
            $this->fail('checkPermission threw an exception when user had permission through role: ' . $e->getMessage());
        }
    }
}
