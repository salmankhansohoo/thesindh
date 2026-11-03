<?php

namespace App\Services;

use App\Models\GlobalSetting;
use App\Services\Settings\SystemSettings;

/**
 * Where backups are stored: this server (Hostinger), Google Drive and S3-compatible storage.
 *
 * Credentials are set in Admin › Settings › Integrations and system (SystemSettings, with .env as the
 * fallback); the owner chooses in Admin › Backup which of the configured destinations are used. Every backup command (scheduled or started from the admin)
 * calls apply() first, so both use the same list.
 */
class BackupDestinations
{
    public const SETTING = 'backup_destinations';

    /** The outcome of the most recent backup, shown on the Backup screen. */
    public const LAST_RESULT = 'backup_last_result';

    /** The destination used when nothing else is chosen or set up. */
    public const DEFAULT = 'backups';

    /**
     * Every supported destination, with whether its settings are filled in (and which are missing).
     *
     * @return array<string, array{disk: string, configured: bool, missing: list<string>}>
     */
    public function all(): array
    {
        // Settings each destination needs (Admin › Settings › Integrations and system).
        $required = [
            'backups' => [],
            'google' => ['google_drive_client_id', 'google_drive_client_secret', 'google_drive_refresh_token'],
            's3' => ['backup_s3_key', 'backup_s3_secret', 'backup_s3_region', 'backup_s3_bucket'],
        ];

        $destinations = [];
        foreach ($required as $disk => $settings) {
            $missing = array_values(array_filter($settings, fn (string $key) => blank(config(SystemSettings::FIELDS[$key]['config']))));
            $destinations[$disk] = ['disk' => $disk, 'configured' => $missing === [], 'missing' => $missing];
        }

        return $destinations;
    }

    /**
     * The chosen destinations that are set up; never empty.
     *
     * @return list<string>
     */
    public function enabled(): array
    {
        $chosen = json_decode((string) GlobalSetting::getSetting(self::SETTING, ''), true);
        $chosen = is_array($chosen) ? $chosen : [self::DEFAULT];

        $usable = array_values(array_filter(
            array_keys($this->all()),
            fn (string $disk) => in_array($disk, $chosen, true) && $this->all()[$disk]['configured'],
        ));

        return $usable ?: [self::DEFAULT];
    }

    /**
     * @param  list<string>  $disks
     */
    public function save(array $disks): void
    {
        GlobalSetting::setSetting(self::SETTING, json_encode(array_values(array_unique($disks))));
    }

    /**
     * Point the backup, clean-up and monitoring commands at the chosen destinations.
     */
    public function apply(): void
    {
        $disks = $this->enabled();

        config([
            'backup.backup.destination.disks' => $disks,
            'backup.monitor_backups.0.disks' => $disks,
        ]);
    }

    /**
     * Remember how the latest backup went (called from the backup package's events). Failure details
     * stay in the log; the screen only says that it failed and where.
     */
    public function recordResult(bool $succeeded, ?string $disk): void
    {
        GlobalSetting::setSetting(self::LAST_RESULT, json_encode([
            'status' => $succeeded ? 'success' : 'failed',
            'disk' => $disk,
            'at' => now()->toIso8601String(),
        ]));
    }
}
