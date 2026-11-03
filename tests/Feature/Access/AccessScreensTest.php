<?php

namespace Tests\Feature\Access;

use App\Enums\AccountStatus;
use App\Models\CmsRole;
use App\Models\ModuleAllocation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.5: the role matrix, content-type allocation, the user access tab with exceptions and
 * the effective-access preview, the change log, approving as Contributor, read-only permissions
 * and the shared `can` map.
 */
class AccessScreensTest extends TestCase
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

    public function test_the_role_matrix_saves_new_permissions_and_allocation_and_logs_them(): void
    {
        $admin = $this->userWithRole('admin');
        $sectionEditor = $this->role('section-editor');
        $history = $this->contentType('history');

        $this->actingAs($admin)->get(route('admin.cms-roles.edit', $sectionEditor))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/CmsRoles/Edit')
                ->has('matrix.modules')
                ->where('role.content_types', null)
                ->where('role.permissions', fn ($permissions) => collect($permissions)->contains('content.publish')));

        $this->actingAs($admin)->put(route('admin.cms-roles.update', $sectionEditor), [
            'name' => $sectionEditor->name,
            'permissions' => ['content.view', 'content.create', 'content.edit_all'],
            'content_types' => [$history->id],
            'is_active' => true,
        ])->assertRedirect(route('admin.cms-roles.index'));

        $editor = $this->userWithRole('section-editor');
        expect($sectionEditor->fresh()->permissions()->pluck('slug')->sort()->values()->all())->toBe(['content.create', 'content.edit_all', 'content.view'])
            ->and($editor->hasPermission('content.publish'))->toBeFalse()
            ->and($editor->hasPermission('content.edit_all'))->toBeTrue();
        $this->actingAs($editor)->get($this->collectionUrl('culture'))->assertForbidden();

        $log = DB::table('access_changes')->where('subject_type', 'role')->where('subject_id', $sectionEditor->id)->pluck('change')->sort()->values()->all();
        expect($log)->toBe(['allocation', 'permissions']);
    }

    public function test_the_role_matrix_rejects_unknown_permissions_and_escalation(): void
    {
        $admin = $this->userWithRole('admin');
        $reviewer = $this->role('reviewer');

        $this->actingAs($admin)->put(route('admin.cms-roles.update', $reviewer), [
            'name' => $reviewer->name, 'permissions' => ['publish-anything'], 'is_active' => true,
        ])->assertSessionHasErrors('permissions.0');

        // Admins don't hold system.manage, so they can't hand it out.
        $this->actingAs($admin)->put(route('admin.cms-roles.update', $reviewer), [
            'name' => $reviewer->name, 'permissions' => ['content.review', 'system.manage'], 'is_active' => true,
        ])->assertForbidden();

        // Someone limited to History can't allocate Culture, or leave a role unlimited.
        $limited = CmsRole::create(['name' => 'History desk', 'slug' => 'history-desk', 'is_active' => true]);
        $limited->permissions()->sync(DB::table('permissions')->whereIn('slug', ['roles.manage', 'content.view'])->pluck('id'));
        ModuleAllocation::create(['subject_type' => 'role', 'subject_id' => $limited->id, 'module' => 'content', 'content_type_id' => $this->contentType('history')->id, 'effect' => 'allow']);
        $deskLead = User::factory()->create();
        $deskLead->assignRole($limited);

        $this->actingAs($deskLead)->post(route('admin.cms-roles.store'), [
            'name' => 'Culture desk', 'permissions' => ['content.view'], 'content_types' => [$this->contentType('culture')->id],
        ])->assertForbidden();
        $this->actingAs($deskLead)->post(route('admin.cms-roles.store'), [
            'name' => 'Everything desk', 'permissions' => ['content.view'], 'content_types' => null,
        ])->assertForbidden();
        $this->actingAs($deskLead)->post(route('admin.cms-roles.store'), [
            'name' => 'History juniors', 'permissions' => ['content.view'], 'content_types' => [$this->contentType('history')->id],
        ])->assertRedirect(route('admin.cms-roles.index'));
    }

    public function test_the_user_access_tab_sets_one_role_adds_exceptions_and_explains_access(): void
    {
        $admin = $this->userWithRole('admin');
        $person = $this->userWithRole('author');
        $culture = $this->contentType('culture');

        // A new global role replaces the old one (decision A7).
        $this->actingAs($admin)->post(route('admin.users.assignRole', $person), ['role_id' => $this->role('reviewer')->id])->assertRedirect();
        expect($person->fresh()->roles()->pluck('slug')->all())->toBe(['reviewer']);

        // Nobody gives a role at or above their own.
        $this->actingAs($admin)->post(route('admin.users.assignRole', $person), ['role_id' => $this->role('admin')->id])->assertForbidden();

        $publish = DB::table('permissions')->where('slug', 'content.publish')->value('id');
        $this->actingAs($admin)->post(route('admin.users.grantPermission', $person), ['permission_id' => $publish, 'expires_at' => now()->addWeek()->toDateTimeString()])->assertRedirect();
        $this->actingAs($admin)->post(route('admin.users.allocateContentType', $person), ['content_type_id' => $culture->id, 'effect' => 'deny'])->assertRedirect();

        $this->actingAs($admin)->get(route('admin.users.show', $person))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Users/Show')
                ->where('access.effective.permissions', fn ($permissions) => $permissions['content.publish']['granted'] === true
                    && $permissions['content.review']['sources'][0] === 'Role: Reviewer'
                    && $permissions['content.delete']['granted'] === false)
                ->where('access.effective.content_types.all', false)
                ->has('access.allocations', 1)
                ->where('access.changes', fn ($changes) => collect($changes)->pluck('change')->sort()->values()->all() === ['exceptions', 'exceptions', 'roles']));

        expect($person->fresh()->hasPermission('content.publish'))->toBeTrue();
        $this->actingAs($person)->get($this->collectionUrl('culture'))->assertForbidden();

        $allocation = ModuleAllocation::where('subject_type', 'user')->where('subject_id', $person->id)->firstOrFail();
        $this->actingAs($admin)->delete(route('admin.users.removeContentTypeAllocation', [$person, $allocation]))->assertRedirect();
        expect(ModuleAllocation::whereKey($allocation->id)->exists())->toBeFalse();
    }

    public function test_approving_a_sign_up_gives_the_chosen_role(): void
    {
        $admin = $this->userWithRole('admin');
        $pending = User::factory()->create(['account_status' => AccountStatus::Pending->value]);

        $this->actingAs($admin)->get(route('admin.users.index'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('roles', fn ($roles) => collect($roles)->pluck('slug')->contains('contributor') && ! collect($roles)->pluck('slug')->contains('admin')));

        $this->actingAs($admin)->post(route('admin.users.approve', $pending), ['role_id' => $this->role('contributor')->id])->assertRedirect();

        expect($pending->fresh()->account_status->value ?? $pending->fresh()->account_status)->toBe(AccountStatus::Approved->value)
            ->and($pending->fresh()->roles()->pluck('slug')->all())->toBe(['contributor']);
    }

    public function test_permissions_are_a_read_only_reference(): void
    {
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->get(route('admin.permissions.index'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Permissions/Index')->has('modules'));

        $this->actingAs($admin)->get('/admin/permissions/create')->assertNotFound();
        $this->actingAs($admin)->post('/admin/permissions', ['name' => 'Anything'])->assertStatus(405);
    }

    public function test_the_shared_can_map_matches_the_server(): void
    {
        $editor = $this->userWithRole('editor');

        $this->actingAs($editor)->get(route('admin.dashboard'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('auth.user.can', fn ($can) => $can['content.publish'] === true
                    && $can['publish-posts'] === true
                    && $can['system.manage'] === false
                    && $can['users.manage'] === false));
    }
}
