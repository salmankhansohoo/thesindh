<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Services\Settings\SystemSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Settings that used to live only in .env are managed in Admin › Settings › Integrations and system:
 * saved values win over .env, secrets are encrypted and never sent to the browser, and removing a
 * saved value brings the .env value back.
 */
class SystemSettingsTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        $this->withoutMiddleware(\Illuminate\Auth\Middleware\RequirePassword::class);
        $this->withoutVite();
    }

    public function test_saved_values_override_env_and_secrets_are_encrypted(): void
    {
        config(['filesystems.disks.google.folder' => 'From env']);
        $superAdmin = $this->userWithRole('super-admin');

        $this->actingAs($superAdmin)->put(route('admin.settings.system.update'), ['values' => [
            'google_drive_folder' => 'Backups 2026',
            'google_drive_refresh_token' => 'refresh-secret-value',
            'media_signed_url_days' => 7,
            'media_protect_storage' => false,
        ]])->assertRedirect(route('admin.settings.system'));

        $stored = DB::table('global_settings')->where('key', 'google_drive_refresh_token')->value('value');
        expect($stored)->not->toContain('refresh-secret-value');

        SystemSettings::apply();
        expect(config('filesystems.disks.google.folder'))->toBe('Backups 2026')
            ->and(config('filesystems.disks.google.refreshToken'))->toBe('refresh-secret-value')
            ->and(config('protected_storage.signed_url_days'))->toBe(7)
            ->and(config('protected_storage.protect_media'))->toBeFalse();
    }

    public function test_secrets_never_reach_the_browser_and_an_empty_secret_keeps_the_saved_one(): void
    {
        $superAdmin = $this->userWithRole('super-admin');
        SystemSettings::save('backup_archive_password', 'archive-secret');

        $this->actingAs($superAdmin)->get(route('admin.settings.system'))->assertOk()
            ->assertDontSee('archive-secret')
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Settings/System')
                ->where('fields', fn ($fields) => collect($fields)->firstWhere('key', 'backup_archive_password')['value'] === null
                    && collect($fields)->firstWhere('key', 'backup_archive_password')['source'] === 'database'));

        $this->actingAs($superAdmin)->put(route('admin.settings.system.update'), ['values' => ['backup_archive_password' => '']]);
        SystemSettings::apply();
        expect(config('backup.backup.password'))->toBe('archive-secret');

        // Removing it brings .env back.
        $this->actingAs($superAdmin)->put(route('admin.settings.system.update'), ['clear' => ['backup_archive_password']]);
        expect(SystemSettings::isSaved('backup_archive_password'))->toBeFalse();
    }

    public function test_env_values_can_be_copied_into_the_database(): void
    {
        config(['filesystems.disks.s3.bucket' => 'env-bucket', 'filesystems.disks.s3.secret' => 'env-secret']);
        $superAdmin = $this->userWithRole('super-admin');

        $this->actingAs($superAdmin)->post(route('admin.settings.system.import'))->assertRedirect();

        expect(SystemSettings::isSaved('backup_s3_bucket'))->toBeTrue()
            ->and(SystemSettings::decode('backup_s3_secret', GlobalSetting::allSettings()['backup_s3_secret']))->toBe('env-secret');
    }

    public function test_values_are_validated_and_only_super_admins_get_in(): void
    {
        $superAdmin = $this->userWithRole('super-admin');
        $this->actingAs($superAdmin)->put(route('admin.settings.system.update'), ['values' => [
            'backup_notify_email' => 'not-an-email',
            'chat_polling_interval' => 1,
        ]])->assertSessionHasErrors(['values.backup_notify_email', 'values.chat_polling_interval']);

        $admin = $this->userWithRole('admin');
        $this->actingAs($admin)->get(route('admin.settings.system'))->assertForbidden();
        $this->actingAs($admin)->put(route('admin.settings.system.update'), ['values' => []])->assertForbidden();
    }

    public function test_the_chat_polling_interval_is_shared_with_pages(): void
    {
        SystemSettings::save('chat_polling_interval', 12);
        SystemSettings::apply();

        $this->actingAs($this->userWithRole('editor'))->get(route('admin.dashboard'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('chatPollingInterval', 12));
    }
}
