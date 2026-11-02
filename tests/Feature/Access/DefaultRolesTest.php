<?php

namespace Tests\Feature\Access;

use App\Services\Access\DefaultRoles;
use App\Services\Access\PermissionRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.1 (decision A6): the recommended roles exist with their default permissions, and the
 * content rules apply to them through the new permission names.
 */
class DefaultRolesTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_every_registry_permission_and_added_role_is_installed(): void
    {
        expect(DB::table('permissions')->whereIn('slug', PermissionRegistry::all())->count())->toBe(count(PermissionRegistry::all()))
            ->and(DB::table('permissions')->where('slug', 'content.publish')->value('module'))->toBe('content');

        foreach (array_keys(DefaultRoles::added()) as $slug) {
            expect(DB::table('cms_roles')->where('slug', $slug)->exists())->toBeTrue("{$slug} missing");
        }
    }

    public function test_added_roles_get_the_planned_content_rights(): void
    {
        $type = $this->contentType('history');
        $others = (object) ['created_by' => 999999, 'status' => 'published'];

        $expected = [
            //                 create publish edit-others review
            'managing-editor' => [true, true, true, true],
            'section-editor' => [true, true, true, true],
            'reviewer' => [false, false, false, true],
            'researcher' => [true, false, false, false],
            'translator' => [false, false, false, false],
            'media-manager' => [false, false, false, false],
            'viewer' => [false, false, false, false],
        ];

        foreach ($expected as $role => $rights) {
            $user = $this->userWithRole($role);
            $gate = Gate::forUser($user);

            expect([
                $gate->allows('entry.create', [$type]),
                $gate->allows('entry.publish', [$type]),
                $gate->allows('entry.update', [$type, $others]),
                $user->hasPermission('content.review'),
            ])->toBe($rights, "Unexpected rights for {$role}")
                ->and($user->hasPermission('access-admin'))->toBeTrue();
        }
    }

    public function test_installing_again_keeps_changes_made_to_roles_unless_reset(): void
    {
        $reviewer = \App\Models\CmsRole::where('slug', 'reviewer')->firstOrFail();
        $reviewer->permissions()->detach();

        DefaultRoles::install();
        expect($reviewer->permissions()->count())->toBe(0);

        DefaultRoles::install(reset: true);
        expect($reviewer->permissions()->pluck('slug')->all())->toContain('content.review');
    }
}
