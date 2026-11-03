<?php

namespace Tests\Feature;

use App\Models\CmsRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.6: no one can take over an equal or higher account, hand out access they
 * don't hold, or lock the site out of its last Super Admin.
 */
class UserRoleSafetyTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    public function test_an_expiring_role_belongs_only_to_its_own_user(): void
    {
        $subscriber = $this->userWithRole('subscriber');
        $editor = User::factory()->create();
        $editor->assignRole('editor', null, now()->addWeek());

        expect($editor->hasRole('editor'))->toBeTrue()
            ->and($subscriber->hasRole('editor'))->toBeFalse()
            ->and($subscriber->hasPermission('publish-posts'))->toBeFalse();

        // Viewers may look around the admin (roles plan §6); someone with no role may not.
        $this->actingAs(User::factory()->create())->get('/admin/dashboard')->assertForbidden();
    }

    public function test_an_expired_role_no_longer_counts(): void
    {
        $user = User::factory()->create();
        $user->assignRole('editor', null, now()->addMinute());
        $this->travel(2)->minutes();

        expect($user->fresh()->hasRole('editor'))->toBeFalse();
    }

    public function test_admins_can_manage_lower_ranked_users(): void
    {
        $author = $this->userWithRole('author');

        $this->actingAs($this->userWithRole('admin'))->put("/admin/users/{$author->id}", [
            'first_name' => 'Renamed',
            'last_name' => 'Author',
            'email' => $author->email,
        ])->assertRedirect('/admin/users');

        expect($author->fresh()->first_name)->toBe('Renamed');
    }

    public function test_admins_cannot_manage_other_admins(): void
    {
        $otherAdmin = $this->userWithRole('admin');
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->post("/admin/users/{$otherAdmin->id}/suspend")->assertForbidden();
        $this->actingAs($admin)->delete("/admin/users/{$otherAdmin->id}")->assertForbidden();

        expect($otherAdmin->fresh()->isAccountSuspended())->toBeFalse();
    }

    public function test_users_may_update_their_own_details(): void
    {
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->put("/admin/users/{$admin->id}", [
            'first_name' => 'Self',
            'last_name' => 'Edit',
            'email' => $admin->email,
        ])->assertRedirect('/admin/users');

        expect($admin->fresh()->first_name)->toBe('Self');
    }

    public function test_admins_cannot_grant_roles_above_their_own(): void
    {
        $author = $this->userWithRole('author');
        $superAdminRole = CmsRole::where('slug', 'super-admin')->firstOrFail();

        $this->actingAs($this->userWithRole('admin'))
            ->post("/admin/users/{$author->id}/assign-role", ['role_id' => $superAdminRole->id])
            ->assertForbidden();

        expect($author->fresh()->isSuperAdmin())->toBeFalse();
    }

    public function test_admins_can_give_a_lower_role_without_choosing_a_team(): void
    {
        $subscriber = $this->userWithRole('subscriber');
        $authorRole = CmsRole::where('slug', 'author')->firstOrFail();

        $this->actingAs($this->userWithRole('admin'))
            ->post("/admin/users/{$subscriber->id}/assign-role", ['role_id' => $authorRole->id])
            ->assertSessionHas('success');

        expect($subscriber->fresh()->hasRole('author'))->toBeTrue();
    }

    public function test_the_last_super_admin_cannot_be_removed_or_locked_out(): void
    {
        $superAdmin = $this->userWithRole('super-admin');
        $superAdminRole = CmsRole::where('slug', 'super-admin')->firstOrFail();
        $roleRow = $superAdmin->userRoles()->where('role_id', $superAdminRole->id)->firstOrFail();

        $this->actingAs($superAdmin)->delete("/admin/users/{$superAdmin->id}/remove-role", ['user_role_id' => $roleRow->id]);
        $this->actingAs($superAdmin)->delete("/admin/cms-roles/{$superAdminRole->id}/remove-user/{$superAdmin->id}");
        $this->actingAs($superAdmin)->delete('/admin/settings/profile', ['password' => 'password']);

        expect($superAdmin->fresh())->not->toBeNull()
            ->and($superAdmin->fresh()->isSuperAdmin())->toBeTrue();
    }

    public function test_a_second_super_admin_can_be_removed_by_a_super_admin(): void
    {
        $superAdmin = $this->userWithRole('super-admin');
        $second = $this->userWithRole('super-admin');

        $this->actingAs($superAdmin)->delete("/admin/users/{$second->id}")->assertRedirect('/admin/users');

        expect(User::find($second->id))->toBeNull();
    }

    public function test_removing_a_role_needs_rank_over_the_user(): void
    {
        $editor = $this->userWithRole('editor');
        $editorRole = CmsRole::where('slug', 'editor')->firstOrFail();

        $this->actingAs($this->userWithRole('editor'))
            ->delete("/admin/cms-roles/{$editorRole->id}/remove-user/{$editor->id}")
            ->assertForbidden();

        expect($editor->fresh()->hasRole('editor'))->toBeTrue();
    }

    public function test_the_primary_account_keeps_super_admin_explicitly(): void
    {
        // Migration 2026_11_01_130000 gives user #1 the role, replacing the old hidden "id 1" bypass.
        $first = User::findOrFail(1);
        $migration = include database_path('migrations/2026_11_01_130000_make_primary_super_admin_explicit.php');

        expect($first->isSuperAdmin())->toBeFalse();

        $migration->up();

        expect($first->fresh()->isSuperAdmin())->toBeTrue();
    }

    public function test_super_admin_checks_do_not_depend_on_the_role_name(): void
    {
        $superAdmin = $this->userWithRole('super-admin');
        CmsRole::where('slug', 'super-admin')->update(['name' => 'Owner']);

        expect($superAdmin->fresh()->isSuperAdmin())->toBeTrue();

        $this->actingAs($superAdmin)->get('/admin/settings/audit-logs')->assertOk();
    }

    public function test_password_changes_by_admins_still_work_for_lower_ranks(): void
    {
        $author = $this->userWithRole('author');

        $this->actingAs($this->userWithRole('admin'))->put("/admin/users/{$author->id}", [
            'first_name' => $author->first_name,
            'last_name' => $author->last_name,
            'email' => $author->email,
            'password' => 'N3w-Str0ng-Passw0rd!',
            'password_confirmation' => 'N3w-Str0ng-Passw0rd!',
        ])->assertRedirect('/admin/users');

        expect(Hash::check('N3w-Str0ng-Passw0rd!', $author->fresh()->password))->toBeTrue();
        expect(DB::table('user_roles')->where('user_id', $author->id)->count())->toBe(1);
    }
}
