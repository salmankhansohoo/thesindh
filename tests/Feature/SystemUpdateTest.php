<?php

namespace Tests\Feature;

use App\Models\CmsRole;
use App\Models\MediaFolder;
use App\Models\Permission;
use App\Models\SystemUpdateRun;
use App\Models\User;
use App\Services\BackupDestinations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SystemUpdateTest extends TestCase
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

        // Updates need a fresh database backup (1.10); these tests are about the update itself.
        app(BackupDestinations::class)->recordResult(true, 'backups');
    }

    private function userWithRole(string $slug): User
    {
        $user = User::factory()->create();
        $user->assignRole(CmsRole::where('slug', $slug)->firstOrFail());

        return $user;
    }

    private function confirmed(): array
    {
        return ['auth.password_confirmed_at' => time()];
    }

    public function test_super_admin_sees_pending_updates_and_whitelisted_seeders(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession($this->confirmed())
            ->get(route('admin.system.updates'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/System/Updates')
                ->has('pendingMigrations', 0)
                ->where('seeders.0.key', 'navigation')
            );
    }

    public function test_page_asks_for_the_password_first(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->get(route('admin.system.updates'))
            ->assertRedirect(route('password.confirm'));
    }

    public function test_admins_who_are_not_super_admins_are_refused(): void
    {
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->withSession($this->confirmed())->get(route('admin.system.updates'))->assertForbidden();
        $this->actingAs($admin)->withSession($this->confirmed())->post(route('admin.system.updates.migrate'))->assertForbidden();
    }

    public function test_only_whitelisted_seeders_can_run(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession($this->confirmed())
            ->post(route('admin.system.updates.seed'), ['seeder' => 'UsersSeeder'])
            ->assertSessionHasErrors('seeder');
    }

    public function test_reset_seeders_require_typing_reset(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession($this->confirmed())
            ->post(route('admin.system.updates.seed'), ['seeder' => 'roles-permissions'])
            ->assertSessionHasErrors('confirm');
    }

    public function test_run_updates_applies_migrations_and_reports_output(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession($this->confirmed())
            ->post(route('admin.system.updates.migrate'))
            ->assertRedirect(route('admin.system.updates'))
            ->assertSessionHas('success', 'Database updated.')
            ->assertSessionHas('system_update_output');
    }

    public function test_actions_bounce_back_when_the_password_confirmation_expired(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession(['auth.password_confirmed_at' => time() - 99999])
            ->post(route('admin.system.updates.migrate'))
            ->assertRedirect(route('admin.system.updates'))
            ->assertSessionMissing('success');
    }

    public function test_source_is_served_only_for_known_files(): void
    {
        $admin = $this->userWithRole('super-admin');

        $this->actingAs($admin)->withSession($this->confirmed())
            ->getJson(route('admin.system.updates.source', ['type' => 'seeder', 'name' => 'NavigationSeeder']))
            ->assertOk()
            ->assertJsonPath('file', 'database/seeders/NavigationSeeder.php');

        foreach ([['seeder', '../../.env'], ['seeder', 'NotASeeder'], ['migration', '../../.env'], ['migration', 'unknown_migration']] as [$type, $name]) {
            $this->actingAs($admin)->withSession($this->confirmed())
                ->getJson(route('admin.system.updates.source', ['type' => $type, 'name' => $name]))
                ->assertNotFound();
        }
    }

    public function test_seeder_preview_reports_changes_without_saving_them(): void
    {
        $this->assertSame(0, MediaFolder::count());

        $this->actingAs($this->userWithRole('super-admin'))
            ->postJson(route('admin.system.updates.preview'), ['seeder' => 'media-folders'])
            ->assertOk()
            ->assertJsonPath('created.0.model', 'MediaFolder')
            ->assertJsonPath('created.0.label', 'Media Library');

        $this->assertSame(0, MediaFolder::count());
    }

    public function test_seeder_runs_are_recorded_in_history(): void
    {
        $admin = $this->userWithRole('super-admin');

        $this->actingAs($admin)->withSession($this->confirmed())
            ->post(route('admin.system.updates.seed'), ['seeder' => 'media-folders'])
            ->assertRedirect(route('admin.system.updates'));

        $run = SystemUpdateRun::sole();
        $this->assertSame(['seed', 'media-folders', 'success', $admin->id], [$run->type, $run->target, $run->status, $run->user_id]);
    }

    /** Milestone 1.10 (N-02): no update without a fresh database backup. */
    public function test_updates_take_a_backup_first_and_stop_when_none_can_be_made(): void
    {
        $admin = $this->userWithRole('super-admin');
        \App\Models\GlobalSetting::setSetting(BackupDestinations::LAST_RESULT, json_encode(['status' => 'success', 'disk' => 'backups', 'at' => now()->subDay()->toIso8601String()]));

        // The backup attempt fails, so nothing runs and the admin is told why.
        \Illuminate\Support\Facades\Artisan::shouldReceive('call')->once()->with('backup:run', ['--only-db' => true])->andReturn(1);

        $this->actingAs($admin)->withSession($this->confirmed())
            ->post(route('admin.system.updates.migrate'))
            ->assertRedirect(route('admin.system.updates'))
            ->assertSessionHas('error', fn (string $message) => str_contains($message, 'No fresh database backup'));

        expect(SystemUpdateRun::count())->toBe(0);
    }

    /** Milestone 1.10 (N-02): failure details go to the log, not the screen. */
    public function test_failures_show_a_plain_message(): void
    {
        $admin = $this->userWithRole('super-admin');
        $this->mock(\App\Services\SystemUpdateService::class, fn ($mock) => $mock
            ->shouldReceive('runMigrations')->andThrow(new \RuntimeException('SQLSTATE[42000]: secret table detail')));

        $this->actingAs($admin)->withSession($this->confirmed())
            ->post(route('admin.system.updates.migrate'))
            ->assertSessionHas('error', fn (string $message) => ! str_contains($message, 'SQLSTATE') && str_contains($message, 'stopped'));
    }
}
