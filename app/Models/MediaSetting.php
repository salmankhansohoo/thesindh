<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Http\UploadedFile;
use Symfony\Component\Mime\MimeTypes;

class MediaSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'description',
        'group',
        'is_public',
    ];

    protected $casts = [
        'value' => 'array',
        'is_public' => 'boolean',
    ];

    /**
     * Get setting value by key.
     */
    public static function get(string $key, $default = null)
    {
        $setting = static::where('key', $key)->first();
        return $setting ? $setting->value : $default;
    }

    /**
     * Set setting value by key.
     */
    public static function set(string $key, $value, ?string $description = null, string $group = 'general'): self
    {
        return static::updateOrCreate(
            ['key' => $key],
            [
                'value' => $value,
                'description' => $description,
                'group' => $group,
            ]
        );
    }

    /**
     * Get all settings by group.
     */
    public static function getByGroup(string $group): array
    {
        return static::where('group', $group)
            ->get()
            ->pluck('value', 'key')
            ->toArray();
    }

    /**
     * Get all upload settings.
     */
    public static function getUploadSettings(): array
    {
        return static::getByGroup('upload');
    }

    /**
     * Get all optimization settings.
     */
    public static function getOptimizationSettings(): array
    {
        return static::getByGroup('optimization');
    }

    /**
     * Check if responsive friendly upload is enabled.
     */
    public static function isResponsiveFriendlyUploadEnabled(): bool
    {
        return (bool) static::get('responsive_friendly_upload', true);
    }

    /**
     * Check if size optimization is enabled.
     */
    public static function isSizeOptimizationEnabled(): bool
    {
        return (bool) static::get('size_optimization', true);
    }

    /**
     * Check if auto orientation is enabled.
     */
    public static function isAutoOrientationEnabled(): bool
    {
        return (bool) static::get('auto_orientation', true);
    }

    /**
     * Get maximum file size in bytes.
     */
    public static function getMaxFileSize(): int
    {
        return (int) static::get('max_file_size', 10) * 1024 * 1024; // Convert MB to bytes
    }

    /**
     * Get maximum file size in kilobytes for Laravel validation rules.
     */
    public static function getMaxFileSizeKb(): int
    {
        return max(1, (int) floor(self::getMaxFileSize() / 1024));
    }

    /**
     * Get the effective PHP server upload limit in bytes.
     */
    public static function getServerUploadLimitBytes(): int
    {
        $uploadMax = self::parseIniSize((string) ini_get('upload_max_filesize'));
        $postMax = self::parseIniSize((string) ini_get('post_max_size'));

        if ($uploadMax <= 0 && $postMax <= 0) {
            return PHP_INT_MAX;
        }

        if ($uploadMax <= 0) {
            return $postMax;
        }

        if ($postMax <= 0) {
            return $uploadMax;
        }

        return min($uploadMax, $postMax);
    }

    /**
     * @return array{max_file_size_mb: int, max_file_size_bytes: int, max_file_size_kb: int, allowed_file_types: array<int, string>, server_limit_bytes: int}
     */
    public static function getPublicUploadConfig(): array
    {
        return [
            'max_file_size_mb' => (int) static::get('max_file_size', 10),
            'max_file_size_bytes' => static::getMaxFileSize(),
            'max_file_size_kb' => static::getMaxFileSizeKb(),
            'allowed_file_types' => static::getAllowedFileTypes(),
            'server_limit_bytes' => static::getServerUploadLimitBytes(),
        ];
    }

    /**
     * Parse a PHP ini size value (e.g. 10M, 2G) into bytes.
     */
    protected static function parseIniSize(string $value): int
    {
        $value = trim($value);

        if ($value === '' || $value === '-1') {
            return PHP_INT_MAX;
        }

        if (is_numeric($value)) {
            return (int) $value;
        }

        $unit = strtoupper(substr($value, -1));
        $number = (int) substr($value, 0, -1);

        return match ($unit) {
            'K' => $number * 1024,
            'M' => $number * 1048576,
            'G' => $number * 1073741824,
            default => (int) $value,
        };
    }

    /**
     * Get allowed file types.
     */
    public static function getAllowedFileTypes(): array
    {
        $types = static::get('allowed_file_types', ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'pdf']);

        // Executable / document types are never uploadable, whatever the saved settings say.
        return array_values(array_diff(
            array_map('strtolower', (array) $types),
            self::BLOCKED_FILE_TYPES,
        ));
    }

    /**
     * Extensions that could run on the server or as a page in the visitor's browser.
     */
    public const BLOCKED_FILE_TYPES = [
        'php', 'php3', 'php4', 'php5', 'php7', 'php8', 'phtml', 'phar', 'pht', 'phps',
        'html', 'htm', 'xhtml', 'xht', 'shtml', 'js', 'mjs', 'cjs', 'htaccess', 'htpasswd',
        'cgi', 'pl', 'py', 'sh', 'bash', 'exe', 'bat', 'cmd', 'com', 'jsp', 'asp', 'aspx',
    ];

    /**
     * Detected content types that are also correct for these extensions
     * (file-type detectors disagree on a few formats).
     */
    private const EXTRA_CONTENT_MATCHES = [
        'svg' => ['image/svg', 'text/xml', 'application/xml'],
        'ico' => ['image/x-icon', 'image/vnd.microsoft.icon'],
        'mp3' => ['audio/mpeg', 'audio/mp3'],
        'm4a' => ['audio/mp4', 'audio/x-m4a', 'video/mp4'],
        'webm' => ['video/webm', 'audio/webm'],
        'csv' => ['text/plain', 'text/csv', 'application/csv'],
        'json' => ['application/json', 'text/plain'],
        'docx' => ['application/zip'],
        'xlsx' => ['application/zip'],
        'pptx' => ['application/zip'],
    ];

    /**
     * Why an uploaded file must be refused, or null when it may be stored.
     *
     * The extension must be allowed and must match what the file actually contains,
     * so a page or script can't be uploaded under an image name.
     *
     * @param  list<string>|null  $allowedExtensions  defaults to the Media Settings list
     */
    public static function uploadRejectionReason(UploadedFile $file, ?array $allowedExtensions = null): ?string
    {
        $allowed = array_values(array_diff(
            array_map('strtolower', $allowedExtensions ?? static::getAllowedFileTypes()),
            self::BLOCKED_FILE_TYPES,
        ));
        $name = $file->getClientOriginalName();
        $extension = strtolower($file->getClientOriginalExtension());

        if ($allowed === []) {
            return 'No file types are allowed for upload. Add some in Media Settings.';
        }

        if (! in_array($extension, $allowed, true)) {
            return "File type not allowed: {$name}";
        }

        if (! static::contentMatchesExtension($file, $extension)) {
            return "The contents of {$name} don't match its .{$extension} extension.";
        }

        return null;
    }

    public static function contentMatchesExtension(UploadedFile $file, string $extension): bool
    {
        // Read the actual bytes; a client-supplied or name-based type can't be trusted.
        $path = $file->getRealPath();
        $detected = $path ? strtolower((string) MimeTypes::getDefault()->guessMimeType($path)) : '';

        if ($detected === '') {
            return false;
        }

        return in_array($extension, MimeTypes::getDefault()->getExtensions($detected), true)
            || in_array($detected, self::EXTRA_CONTENT_MATCHES[$extension] ?? [], true);
    }

    /**
     * Get image quality setting.
     */
    public static function getImageQuality(): int
    {
        return (int) static::get('image_quality', 85);
    }

    /**
     * Get thumbnail sizes configuration.
     */
    public static function getThumbnailSizes(): array
    {
        return static::get('thumbnail_sizes', [
            'small' => ['width' => 150, 'height' => 150],
            'medium' => ['width' => 300, 'height' => 300],
            'large' => ['width' => 800, 'height' => 600],
        ]);
    }

    /**
     * Check if thumbnails should be generated.
     */
    public static function shouldGenerateThumbnails(): bool
    {
        return (bool) static::get('generate_thumbnails', true);
    }

    /**
     * Check if video previews should be generated.
     */
    public static function shouldGenerateVideoPreviews(): bool
    {
        return (bool) static::get('generate_video_previews', true);
    }

    /**
     * Check if video metadata should be extracted.
     */
    public static function shouldExtractVideoMetadata(): bool
    {
        return (bool) static::get('extract_video_metadata', true);
    }

    /**
     * Get video preview time offset.
     */
    public static function getVideoPreviewTimeOffset(): string
    {
        return static::get('video_preview_time_offset', '00:00:05');
    }

    /**
     * Get video preview quality.
     */
    public static function getVideoPreviewQuality(): int
    {
        return (int) static::get('video_preview_quality', 2);
    }

    /**
     * Get allowed video file types.
     */
    public static function getAllowedVideoTypes(): array
    {
        return static::get('allowed_video_types', [
            'mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', 'm4v', '3gp', 'ogv'
        ]);
    }

    public static function hasProtectMediaStorageSetting(): bool
    {
        return static::where('key', 'protect_media_storage')->exists();
    }

    public static function isMediaStorageProtected(): bool
    {
        return (bool) static::get('protect_media_storage', true);
    }
}
