<?php

namespace Tests\Feature\Access;

use App\Models\CmsRole;
use App\Models\Permission;
use App\Services\Access\AccessService;
use App\Services\Access\PermissionRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.1: one cached access summary per user, old and new permission names side by side.
 */
class AccessServiceTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_old_slugs_resolve_to_new_permissions(): void
    {
        $editor = $this->userWithRole('editor');
        $author = $this->userWithRole('author');

        expect($editor->hasPermission('content.publish'))->toBeTrue()
            ->and($editor->hasPermission('content.edit_all'))->toBeTrue()
            ->and($editor->hasPermission('publish-posts'))->toBeTrue()
            ->and($author->hasPermission('content.edit_own'))->toBeTrue()
            ->and($author->hasPermission('content.edit_all'))->toBeFalse()
            ->and($author->hasPermission('content.publish'))->toBeFalse()
            ->and($author->hasPermission('edit-posts'))->toBeTrue();
    }

    public function test_a_broader_permission_does_not_count_as_an_unrelated_old_one(): void
    {
        $reviewer = $this->userWithRole('contributor');
        $reviewPermission = Permission::firstOrCreate(['slug' => 'content.review'], ['name' => 'Review', 'is_active' => true]);
        $reviewer->givePermissionTo($reviewPermission);

        expect($reviewer->hasPermission('content.review'))->toBeTrue()
            ->and($reviewer->hasPermission('publish-posts'))->toBeFalse();
    }

    public function test_entering_the_admin_needs_any_module(): void
    {
        $nobody = \App\Models\User::factory()->create();
        $contributor = $this->userWithRole('contributor');

        expect($nobody->hasPermission('access-admin'))->toBeFalse()
            ->and($contributor->hasPermission('access-admin'))->toBeTrue();
    }

    public function test_access_is_read_once_and_changes_apply_straight_away(): void
    {
        $author = $this->userWithRole('author');
        $author->hasPermission('content.view');

        DB::enableQueryLog();
        foreach (range(1, 20) as $i) {
            $author->hasPermission('content.edit_own');
            $author->hasRole('author');
        }
        expect(count(DB::getQueryLog()))->toBe(0);
        DB::disableQueryLog();

        // Giving the Author role publishing takes effect without waiting for the cache.
        $publish = Permission::where('slug', 'publish-posts')->firstOrFail();
        CmsRole::where('slug', 'author')->firstOrFail()->permissions()->attach($publish->id);
        app(AccessService::class)->flush();

        expect($author->hasPermission('content.publish'))->toBeTrue();

        $author->removeRole('author');
        expect($author->hasPermission('content.view'))->toBeFalse()
            ->and($author->hasRole('author'))->toBeFalse();
    }

    public function test_super_admins_hold_every_permission(): void
    {
        $superAdmin = $this->userWithRole('super-admin');

        expect(app(AccessService::class)->permissions($superAdmin))->toBe(PermissionRegistry::all())
            ->and($superAdmin->hasPermission('system.manage'))->toBeTrue();
    }
}
