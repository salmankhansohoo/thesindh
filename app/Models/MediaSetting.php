<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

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
    public static function set(string $key, $value, string $description = null, string $group = 'general'): self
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
     * Get allowed file types.
     */
    public static function getAllowedFileTypes(): array
    {
        return static::get('allowed_file_types', ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'pdf']);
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
}
