<?php

namespace Tests\Feature\Access;

use App\Models\CmsRole;
use App\Models\ModuleAllocation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.6.2 (roles plan §7): nobody gives out what they don't hold, nobody raises themselves,
 * only a Super Admin touches the Super Admin role, and the last Super Admin stays one. Rank rules
 * for managing people are in UserRoleSafetyTest; these cover the role matrix and exception paths.
 */
class EscalationTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    private function role(string $slug): CmsRole
    {
        return CmsRole::where('slug', $slug)->firstOrFail();
    }

    private function permissionId(string $slug): int
    {
        return (int) DB::table('permissions')->where('slug', $slug)->value('id');
    }

    public function test_nobody_grants_a_permission_they_do_not_hold(): void
    {
        $admin = $this->userWithRole('admin');
        $author = $this->userWithRole('author');

        // As a personal exception …
        $this->actingAs($admin)->post(route('admin.users.grantPermission', $author), ['permission_id' => $this->permissionId('system.manage')])->assertForbidden();
        // … or by putting it in a role.
        $this->actingAs($admin)->post(route('admin.cms-roles.store'), ['name' => 'Backups', 'permissions' => ['system.manage']])->assertForbidden();

        expect($author->fresh()->hasPermission('system.manage'))->toBeFalse()
            ->and(CmsRole::where('name', 'Backups')->exists())->toBeFalse();
    }

    public function test_exceptions_use_the_matrix_permissions_only(): void
    {
        $admin = $this->userWithRole('admin');
        $author = $this->userWithRole('author');

        $this->actingAs($admin)->post(route('admin.users.grantPermission', $author), ['permission_id' => $this->permissionId('publish-posts')])->assertStatus(422);
    }

    public function test_nobody_raises_themselves(): void
    {
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->post(route('admin.users.grantPermission', $admin), ['permission_id' => $this->permissionId('content.view')])->assertForbidden();
        $this->actingAs($admin)->post(route('admin.users.assignRole', $admin), ['role_id' => $this->role('super-admin')->id])->assertForbidden();
        $this->actingAs($admin)->post(route('admin.users.allocateContentType', $admin), ['content_type_id' => $this->contentType('history')->id, 'effect' => 'allow'])->assertForbidden();

        // Nor through the role they hold.
        $role = $this->role('admin');
        $this->actingAs($admin)->put(route('admin.cms-roles.update', $role), ['name' => $role->name, 'permissions' => ['content.view'], 'is_active' => true])->assertForbidden();

        expect($admin->fresh()->roles()->pluck('slug')->all())->toBe(['admin']);
    }

    public function test_only_a_super_admin_changes_the_super_admin_role(): void
    {
        $admin = $this->userWithRole('admin');
        $superAdminRole = $this->role('super-admin');

        $this->actingAs($admin)->put(route('admin.cms-roles.update', $superAdminRole), [
            'name' => $superAdminRole->name, 'permissions' => ['content.view'], 'is_active' => true,
        ])->assertForbidden();
        $this->actingAs($admin)->get(route('admin.cms-roles.show', $superAdminRole))->assertOk()
            ->assertInertia(fn ($page) => $page->where('canEdit', false));

        $superAdmin = $this->userWithRole('super-admin');
        $this->actingAs($superAdmin)->get(route('admin.cms-roles.show', $superAdminRole))->assertOk()
            ->assertInertia(fn ($page) => $page->where('canEdit', true));
    }

    public function test_the_last_super_admin_keeps_the_role_when_given_another(): void
    {
        $superAdmin = User::whereHas('roles', fn ($q) => $q->where('slug', 'super-admin'))->first() ?? $this->userWithRole('super-admin');
        User::whereKeyNot($superAdmin->id)->whereHas('roles', fn ($q) => $q->where('slug', 'super-admin'))->get()->each->removeRole('super-admin');
        $other = $this->userWithRole('super-admin');
        $other->removeRole('super-admin');

        $this->actingAs($superAdmin)->post(route('admin.users.assignRole', $superAdmin), ['role_id' => $this->role('editor')->id]);

        expect($superAdmin->fresh()->isSuperAdmin())->toBeTrue();
    }

    public function test_someone_limited_to_some_content_types_cannot_hand_out_others(): void
    {
        $deskRole = CmsRole::create(['name' => 'History desk lead', 'slug' => 'history-desk-lead', 'is_active' => true]);
        $deskRole->permissions()->sync(DB::table('permissions')->whereIn('slug', ['users.view', 'users.edit_all', 'users.manage', 'roles.manage', 'content.view'])->pluck('id'));
        ModuleAllocation::create(['subject_type' => 'role', 'subject_id' => $deskRole->id, 'module' => 'content', 'content_type_id' => $this->contentType('history')->id, 'effect' => 'allow']);
        $lead = User::factory()->create();
        $lead->assignRole($deskRole);
        $author = $this->userWithRole('author');

        $this->actingAs($lead)->post(route('admin.users.allocateContentType', $author), ['content_type_id' => $this->contentType('culture')->id, 'effect' => 'allow'])->assertForbidden();
        $this->actingAs($lead)->post(route('admin.users.allocateContentType', $author), ['content_type_id' => $this->contentType('history')->id, 'effect' => 'allow'])->assertRedirect();
    }
}
