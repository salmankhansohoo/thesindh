<?php

namespace App\Services;

use App\Models\GlobalSetting;

/**
 * Where backups are stored: this server (Hostinger), Google Drive and S3-compatible storage.
 *
 * Credentials live in .env (config/filesystems.php); the owner chooses in Admin › Backup which of the
 * configured destinations are used. Every backup command (scheduled or started from the admin)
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
     * Every supported destination, with whether its .env settings are filled in.
     *
     * @return array<string, array{disk: string, configured: bool, missing: list<string>}>
     */
    public function all(): array
    {
        $required = [
            'backups' => [],
            'google' => [
                'GOOGLE_DRIVE_CLIENT_ID' => 'filesystems.disks.google.clientId',
                'GOOGLE_DRIVE_CLIENT_SECRET' => 'filesystems.disks.google.clientSecret',
                'GOOGLE_DRIVE_REFRESH_TOKEN' => 'filesystems.disks.google.refreshToken',
            ],
            's3' => [
                'AWS_ACCESS_KEY_ID' => 'filesystems.disks.s3.key',
                'AWS_SECRET_ACCESS_KEY' => 'filesystems.disks.s3.secret',
                'AWS_DEFAULT_REGION' => 'filesystems.disks.s3.region',
                'AWS_BUCKET' => 'filesystems.disks.s3.bucket',
            ],
        ];

        $destinations = [];
        foreach ($required as $disk => $settings) {
            $missing = array_keys(array_filter($settings, fn (string $key) => blank(config($key))));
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
