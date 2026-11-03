<?php

namespace Tests\Feature\Access;

use App\Models\CmsRole;
use App\Models\Permission;
use App\Models\User;
use App\Services\Access\RolesMigration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.4: existing roles and people move onto the new permissions without losing access.
 */
class RolesMigrationTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_old_roles_gain_the_new_permissions_and_people_keep_one_role(): void
    {
        $this->seedCms();

        // The state before 2.4: the editor role holds old slugs only, Managing Editor exists twice.
        $editor = CmsRole::where('slug', 'editor')->firstOrFail();
        $editor->permissions()->sync(Permission::whereIn('slug', ['access-content-manager', 'create-posts', 'edit-posts', 'publish-posts'])->pluck('id'));
        $editor->update(['name' => 'Editor']);
        $duplicate = CmsRole::create(['name' => 'Managing Editor', 'slug' => 'managing-editor', 'is_active' => true]);

        $moved = User::factory()->create();
        $moved->assignRole($duplicate);
        $busy = User::factory()->create(['email' => 'busy@example.test']);
        foreach (['editor', 'author', 'contributor'] as $slug) {
            $busy->assignRole($slug);
        }

        $plan = app(RolesMigration::class)->plan();
        expect($plan['roles']['editor'])->toContain('content.publish')
            ->and($plan['merges']['managing-editor']['users'])->toBe([$moved->id])
            ->and(collect($plan['single_role'])->firstWhere('user_id', $busy->id))->toMatchArray(['keep' => 'editor', 'remove' => ['author', 'contributor']]);

        // The dry run changes nothing.
        Artisan::call('access:migrate', ['--dry-run' => true]);
        expect(CmsRole::where('slug', 'managing-editor')->exists())->toBeTrue();

        app(RolesMigration::class)->apply();

        expect($editor->fresh()->permissions()->pluck('slug')->all())->toContain('content.publish', 'publish-posts')
            ->and($editor->fresh()->name)->toBe('Managing Editor')
            ->and(CmsRole::where('slug', 'managing-editor')->exists())->toBeFalse()
            ->and($moved->fresh()->hasRole('editor'))->toBeTrue()
            ->and($busy->fresh()->roles()->pluck('slug')->all())->toBe(['editor'])
            ->and($busy->fresh()->hasPermission('content.publish'))->toBeTrue();

        // Running it again finds nothing left to do.
        $again = app(RolesMigration::class)->plan();
        expect($again['merges'])->toBe([])->and($again['single_role'])->toBe([]);
    }
}
