<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Services\BackupDestinations;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Spatie\Backup\Events\BackupHasFailed;
use Spatie\Backup\Events\BackupWasSuccessful;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.9: backups to this server, Google Drive and S3 (spatie/laravel-backup).
 */
class BackupTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        config([
            'backup.backup.name' => 'The Sindh',
            'filesystems.disks.google.clientId' => null,
            'filesystems.disks.s3.key' => null,
        ]);
    }

    public function test_only_set_up_destinations_can_be_used(): void
    {
        $destinations = app(BackupDestinations::class);

        expect($destinations->all()['backups']['configured'])->toBeTrue()
            ->and($destinations->all()['google']['configured'])->toBeFalse()
            ->and($destinations->all()['google']['missing'])->toContain('GOOGLE_DRIVE_CLIENT_ID')
            ->and($destinations->enabled())->toBe(['backups']);

        // A destination that isn't set up is ignored even if it was chosen earlier.
        $destinations->save(['google']);
        expect($destinations->enabled())->toBe(['backups']);

        config(['filesystems.disks.s3' => ['driver' => 's3', 'key' => 'k', 'secret' => 's', 'region' => 'eu-west-1', 'bucket' => 'b']]);
        $destinations->save(['backups', 's3']);
        $destinations->apply();
        expect(config('backup.backup.destination.disks'))->toBe(['backups', 's3'])
            ->and(config('backup.monitor_backups.0.disks'))->toBe(['backups', 's3']);
    }

    public function test_the_admin_can_choose_destinations_but_not_unconfigured_ones(): void
    {
        $admin = $this->userWithRole('super-admin');

        $this->actingAs($admin)->from('/admin/backup')->post('/admin/backup/destinations', ['disks' => ['google']])
            ->assertSessionHas('error');
        $this->actingAs($admin)->from('/admin/backup')->post('/admin/backup/destinations', ['disks' => ['backups']])
            ->assertSessionHas('success');

        expect(json_decode(GlobalSetting::getSetting(BackupDestinations::SETTING), true))->toBe(['backups']);
    }

    public function test_backup_now_runs_the_backup_command(): void
    {
        Artisan::shouldReceive('call')->once()->with('backup:run', ['--only-db' => true])->andReturn(0);

        $this->actingAs($this->userWithRole('super-admin'))->from('/admin/backup')
            ->post('/admin/backup/create', ['only_db' => true])
            ->assertSessionHas('success');
    }

    public function test_backups_are_listed_downloaded_and_deleted_per_destination(): void
    {
        $this->withoutVite();
        Storage::fake('backups');
        Storage::disk('backups')->put('The Sindh/2026-11-02-02-00-00.zip', 'zip-bytes');
        $admin = $this->userWithRole('super-admin');

        $this->actingAs($admin)->get('/admin/backup')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('backupInfo.0.disk', 'backups')
            ->where('backupInfo.0.count', 1)
            ->where('destinations.0.enabled', true));

        $file = '2026-11-02-02-00-00.zip';
        $this->actingAs($admin)->get("/admin/backup/download/{$file}?disk=backups")->assertOk()->assertStreamedContent('zip-bytes');
        $this->actingAs($admin)->get('/admin/backup/download/'.urlencode('..%2F.env').'?disk=backups')->assertNotFound();
        $this->actingAs($admin)->get('/admin/backup/download/secrets.txt?disk=backups')->assertNotFound();
        $this->actingAs($admin)->get("/admin/backup/download/{$file}?disk=local")->assertNotFound();

        $this->actingAs($admin)->from('/admin/backup')->delete("/admin/backup/delete/{$file}?disk=backups")->assertSessionHas('success');
        Storage::disk('backups')->assertMissing('The Sindh/2026-11-02-02-00-00.zip');
    }

    public function test_authors_cannot_reach_backups(): void
    {
        $this->actingAs($this->userWithRole('author'))->get('/admin/backup')->assertForbidden();
    }

    public function test_the_latest_result_is_recorded(): void
    {
        event(new BackupWasSuccessful('backups', 'The Sindh'));
        expect(json_decode(GlobalSetting::getSetting(BackupDestinations::LAST_RESULT), true))->toMatchArray(['status' => 'success', 'disk' => 'backups']);

        event(new BackupHasFailed(new Exception('disk full'), 'google', 'The Sindh'));
        expect(json_decode(GlobalSetting::getSetting(BackupDestinations::LAST_RESULT), true))->toMatchArray(['status' => 'failed', 'disk' => 'google']);
    }
}
