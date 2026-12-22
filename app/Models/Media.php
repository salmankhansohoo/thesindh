<?php

namespace App\Models;

use App\Enums\StorageDiskType;
use App\Services\ProtectedStorageService;
use App\Traits\FileUploadTrait;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use OwenIt\Auditing\Contracts\Auditable;

class Media extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;
    use FileUploadTrait;

    protected $fillable = [
        'uuid',
        'model_type',
        'model_id',
        'collection_name',
        'name',
        'file_name',
        'original_name',
        'path',
        'mime_type',
        'extension',
        'size',
        'storage_disk',
        'width',
        'height',
        'title',
        'alt',
        'caption',
        'manipulations',
        'custom_properties',
        'generated_conversions',
        'responsive_images',
        'order_column',
        'folder_id',
        'preview_path',
        'created_by',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'manipulations' => 'array',
        'custom_properties' => 'array',
        'generated_conversions' => 'array',
        'responsive_images' => 'array',
        'width' => 'integer',
        'height' => 'integer',
        'size' => 'integer',
        'order_column' => 'integer',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array
     */
    protected $appends = ['url', 'size_readable'];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            
            // Set default values for JSON fields
            if (empty($model->manipulations)) {
                $model->manipulations = [];
            }
            if (empty($model->custom_properties)) {
                $model->custom_properties = [];
            }
            if (empty($model->generated_conversions)) {
                $model->generated_conversions = [];
            }
            if (empty($model->responsive_images)) {
                $model->responsive_images = [];
            }
            if (empty($model->collection_name)) {
                $model->collection_name = 'default';
            }
        });
    }

    /**
     * Get the folder this media item belongs to.
     */
    public function folder(): BelongsTo
    {
        return $this->belongsTo(MediaFolder::class, 'folder_id');
    }

    /**
     * Get the owning model (polymorphic relation).
     */
    public function model()
    {
        return $this->morphTo();
    }

    /**
     * Get the publicly accessible URL for the media file.
     */
    public function getUrlAttribute(): string
    {
        return static::publicUrl($this->path, $this->storage_disk);
    }

    /**
     * Build a public URL for a file on the public disk without exposing /storage/.
     */
    public static function publicUrl(?string $path, ?string $disk = null, bool $signed = false): string
    {
        if (blank($path)) {
            return '';
        }

        $path = ltrim($path, '/');
        $disk = $disk ?: 'public';

        if (! static::shouldUseMaskedPublicUrl($disk, $path)) {
            return Storage::disk($disk)->url($path);
        }

        $relativePath = Str::after($path, 'media/');
        $plainUrl = url($path);

        if (! $signed && ! app(ProtectedStorageService::class)->isMediaProtectionEnabled()) {
            return $plainUrl;
        }

        if ($signed && app(ProtectedStorageService::class)->isMediaProtectionEnabled()) {
            return URL::temporarySignedRoute(
                'media.public',
                now()->addDays(app(ProtectedStorageService::class)->signedUrlDays()),
                ['path' => $relativePath]
            );
        }

        return $plainUrl;
    }

    /**
     * Signed URL for embedding media on public (unauthenticated) pages.
     */
    public static function signedPublicUrl(?string $path, ?string $disk = null): string
    {
        return static::publicUrl($path, $disk, true);
    }

    /**
     * Re-sign an existing media URL for public frontend output.
     */
    public static function ensureSignedMediaUrl(string $url): string
    {
        if (! app(ProtectedStorageService::class)->isMediaProtectionEnabled() || ! static::isOwnMediaUrl($url)) {
            return $url;
        }

        $path = (string) parse_url(trim($url), PHP_URL_PATH);
        $storagePath = 'media/'.ltrim(Str::after($path, '/media/'), '/');

        return static::signedPublicUrl($storagePath);
    }

    /**
     * An image address visitors can load: files from this site's library are signed, others are left
     * alone. Every image given to a public page goes through this (or signMediaUrlsInText).
     */
    public static function publicImage(?string $url): ?string
    {
        return filled($url) ? static::ensureSignedMediaUrl($url) : $url;
    }

    /**
     * Re-sign every media URL embedded in text (Markdown or HTML), leaving the rest of the text as it is.
     */
    public static function signMediaUrlsInText(string $text): string
    {
        if (! str_contains($text, '/media/') || ! app(ProtectedStorageService::class)->isMediaProtectionEnabled()) {
            return $text;
        }

        return preg_replace_callback(
            '~(?:https?://[^\s"\'()<>]+|(?<![\w/.])/media/[^\s"\'()<>]+)~i',
            fn (array $match) => static::ensureSignedMediaUrl($match[0]),
            $text,
        ) ?? $text;
    }

    /**
     * Whether a value is exactly one URL of a file in this site's media library.
     */
    public static function isOwnMediaUrl(string $value): bool
    {
        $value = trim($value);

        if ($value === '' || preg_match('/\s/', $value) || ! (str_starts_with($value, '/') || preg_match('~^https?://~i', $value))) {
            return false;
        }

        $path = parse_url($value, PHP_URL_PATH);
        if (! is_string($path) || ! str_contains($path, '/media/')) {
            return false;
        }

        $host = parse_url($value, PHP_URL_HOST);

        return $host === null || in_array(strtolower($host), static::ownHosts(), true);
    }

    /**
     * @return list<string>
     */
    protected static function ownHosts(): array
    {
        return array_values(array_unique(array_filter(array_map('strtolower', [
            (string) parse_url((string) config('app.url'), PHP_URL_HOST),
            request()->getHost(),
        ]))));
    }

    /**
     * @return bool Whether this path should be served from /media/... instead of /storage/...
     */
    protected static function shouldUseMaskedPublicUrl(string $disk, string $path): bool
    {
        if (! in_array($disk, ['public', StorageDiskType::LOCAL->value], true)) {
            return false;
        }

        return str_starts_with($path, 'media/');
    }

    /**
     * Get the preview URL for video files.
     */
    public function getPreviewUrlAttribute(): ?string
    {
        if (! $this->preview_path) {
            return null;
        }

        return static::publicUrl($this->preview_path, $this->storage_disk);
    }

    /**
     * Check if this media item is a video file.
     *
     * @return bool
     */
    public function isVideo(): bool
    {
        return str_starts_with($this->mime_type, 'video/');
    }

    /**
     * Check if this media item has a preview.
     *
     * @return bool
     */
    public function hasPreview(): bool
    {
        return !empty($this->preview_path);
    }

    /**
     * Get video information if available.
     *
     * @return array|null
     */
    public function getVideoInfo(): ?array
    {
        if (!$this->isVideo()) {
            return null;
        }

        // Check if video info is stored in custom_properties
        if (isset($this->custom_properties['video_info'])) {
            return $this->custom_properties['video_info'];
        }

        return null;
    }

    /**
     * Get the human-readable file size.
     *
     * @return string
     */
    public function getSizeReadableAttribute(): string
    {
        $size = $this->size;
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $i = 0;
        while ($size >= 1024 && $i < count($units) - 1) {
            $size /= 1024;
            $i++;
        }
        return round($size, 2) . ' ' . $units[$i];
    }
}
