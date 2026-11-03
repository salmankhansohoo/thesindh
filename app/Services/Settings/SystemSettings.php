<?php

namespace App\Services\Settings;

use App\Models\GlobalSetting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

/**
 * Settings that used to live only in .env (backup destinations, media protection, AI defaults,
 * chat polling), now managed in Admin › Settings › Integrations and system and stored in
 * global_settings. Secrets are stored encrypted with APP_KEY.
 *
 * apply() runs at boot and puts every saved value into the config key the code already reads, so
 * nothing else changes. A setting with no saved value keeps whatever .env (or the config default)
 * gives it, so existing servers keep working until the owner saves the page.
 *
 * Standard Laravel settings (app, database, cache, session, queue, mail, broadcasting) and the
 * safety switch ALLOW_DESTRUCTIVE_DB_COMMANDS stay in .env on purpose.
 */
final class SystemSettings
{
    /**
     * key => group (screen section), config key, type, the .env name it replaces, and limits.
     * Types: text, secret, email, url, int, bool.
     */
    public const FIELDS = [
        'backup_s3_key' => ['group' => 's3', 'config' => 'filesystems.disks.s3.key', 'type' => 'text', 'env' => 'AWS_ACCESS_KEY_ID'],
        'backup_s3_secret' => ['group' => 's3', 'config' => 'filesystems.disks.s3.secret', 'type' => 'secret', 'env' => 'AWS_SECRET_ACCESS_KEY'],
        'backup_s3_region' => ['group' => 's3', 'config' => 'filesystems.disks.s3.region', 'type' => 'text', 'env' => 'AWS_DEFAULT_REGION'],
        'backup_s3_bucket' => ['group' => 's3', 'config' => 'filesystems.disks.s3.bucket', 'type' => 'text', 'env' => 'AWS_BUCKET'],
        'backup_s3_endpoint' => ['group' => 's3', 'config' => 'filesystems.disks.s3.endpoint', 'type' => 'url', 'env' => 'AWS_ENDPOINT'],
        'backup_s3_path_style' => ['group' => 's3', 'config' => 'filesystems.disks.s3.use_path_style_endpoint', 'type' => 'bool', 'env' => 'AWS_USE_PATH_STYLE_ENDPOINT'],

        'google_drive_client_id' => ['group' => 'google', 'config' => 'filesystems.disks.google.clientId', 'type' => 'text', 'env' => 'GOOGLE_DRIVE_CLIENT_ID'],
        'google_drive_client_secret' => ['group' => 'google', 'config' => 'filesystems.disks.google.clientSecret', 'type' => 'secret', 'env' => 'GOOGLE_DRIVE_CLIENT_SECRET'],
        'google_drive_refresh_token' => ['group' => 'google', 'config' => 'filesystems.disks.google.refreshToken', 'type' => 'secret', 'env' => 'GOOGLE_DRIVE_REFRESH_TOKEN'],
        'google_drive_folder' => ['group' => 'google', 'config' => 'filesystems.disks.google.folder', 'type' => 'text', 'env' => 'GOOGLE_DRIVE_FOLDER'],

        'backup_notify_email' => ['group' => 'backup', 'config' => 'backup.notifications.mail.to', 'type' => 'email', 'env' => 'BACKUP_NOTIFY_EMAIL'],
        'backup_archive_password' => ['group' => 'backup', 'config' => 'backup.backup.password', 'type' => 'secret', 'env' => 'BACKUP_ARCHIVE_PASSWORD'],
        'backup_dump_binary_path' => ['group' => 'backup', 'config' => 'database.connections.mysql.dump.dump_binary_path', 'type' => 'text', 'env' => 'DB_DUMP_BINARY_PATH'],
        'backup_before_update_minutes' => ['group' => 'backup', 'config' => 'backup.before_update_minutes', 'type' => 'int', 'env' => 'BACKUP_BEFORE_UPDATE_MINUTES', 'min' => 0, 'max' => 1440],

        'media_protect_storage' => ['group' => 'media', 'config' => 'protected_storage.protect_media', 'type' => 'bool', 'env' => 'PROTECT_MEDIA_STORAGE'],
        'media_signed_url_days' => ['group' => 'media', 'config' => 'protected_storage.signed_url_days', 'type' => 'int', 'env' => 'MEDIA_SIGNED_URL_DAYS', 'min' => 1, 'max' => 365],

        'ai_source_language' => ['group' => 'ai', 'config' => 'ai.source_language', 'type' => 'text', 'env' => 'AI_SOURCE_LANGUAGE', 'max' => 10],
        'ai_batch_size' => ['group' => 'ai', 'config' => 'ai.batch_size', 'type' => 'int', 'env' => 'AI_BATCH_SIZE', 'min' => 1, 'max' => 100],

        'cms_shared_entries' => ['group' => 'content', 'config' => 'cms.shared_entries', 'type' => 'bool', 'env' => 'CMS_SHARED_ENTRIES'],

        'chat_polling_interval' => ['group' => 'chat', 'config' => 'chat.polling_interval', 'type' => 'int', 'env' => 'VITE_CHAT_POLLING_INTERVAL', 'min' => 2, 'max' => 120],
    ];

    /**
     * Put every saved value into its config key. Called once per request at boot.
     */
    public static function apply(): void
    {
        $saved = GlobalSetting::allSettings();

        foreach (self::FIELDS as $key => $field) {
            if (! isset($saved[$key]) || $saved[$key] === '') {
                continue;
            }

            $value = self::decode($key, (string) $saved[$key]);
            if ($value !== null) {
                config([$field['config'] => $value]);
            }
        }
    }

    /**
     * The saved value as its type (secrets decrypted), or null when it can't be read.
     */
    public static function decode(string $key, string $stored): mixed
    {
        return match (self::FIELDS[$key]['type']) {
            'secret' => self::decrypt($key, $stored),
            'int' => (int) $stored,
            'bool' => $stored === '1',
            default => $stored,
        };
    }

    /**
     * How a value is stored: secrets encrypted, booleans as 1/0.
     */
    public static function encode(string $key, mixed $value): string
    {
        return match (self::FIELDS[$key]['type']) {
            'secret' => Crypt::encryptString((string) $value),
            'bool' => $value ? '1' : '0',
            default => trim((string) $value),
        };
    }

    /**
     * Whether a value is saved in the database (otherwise .env or the default applies).
     */
    public static function isSaved(string $key): bool
    {
        $saved = GlobalSetting::allSettings();

        return isset($saved[$key]) && $saved[$key] !== '';
    }

    public static function save(string $key, mixed $value): void
    {
        GlobalSetting::updateOrCreate(['key' => $key], ['value' => self::encode($key, $value)]);
    }

    /**
     * Remove the saved value, so .env (or the default) applies again.
     */
    public static function forget(string $key): void
    {
        GlobalSetting::where('key', $key)->get()->each->delete();
    }

    private static function decrypt(string $key, string $stored): ?string
    {
        try {
            return Crypt::decryptString($stored);
        } catch (DecryptException) {
            // Saved under another APP_KEY: ignore it rather than break every request.
            Log::warning("System setting {$key} could not be decrypted; it was saved with a different APP_KEY. Save it again in Admin › Settings › Integrations and system.");

            return null;
        }
    }
}
