<?php

namespace App\Models;

use App\Enums\StorageDiskType;
use App\Traits\FileUploadTrait;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo; // Added
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\App; // Added for environment check
use Illuminate\Support\Facades\Request; // Added for request scheme check
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;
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
     *
     * @return string
     */
    public function getUrlAttribute(): string
    {
        // Use the stored disk, or default to 'local' which often serves as the public disk.
        // Ensure GlobalSetting provides a valid StorageDiskType string or a default like 'local'.
        $diskName = $this->storage_disk ?? GlobalSetting::getSetting('default_storage_disk', StorageDiskType::LOCAL->value);
        $path = $this->path;

        // Check if the determined disk is the one configured as Laravel's 'public' disk
        // This typically means files are in storage/app/public and symlinked.
        // We compare with the actual value of StorageDiskType::LOCAL as it's the most likely candidate for public-like behavior.
        if ($diskName === StorageDiskType::LOCAL->value && config('filesystems.disks.public.driver') === 'local') {
            if (App::runningInConsole()) {
                // In console, Storage::url() for the 'public' disk (which is 'local' driver) is preferred.
                // This relies on 'url' in config/filesystems.php being set correctly (e.g. using APP_URL).
                return Storage::disk('public')->url($path); // Explicitly use 'public' disk configuration
            } else {
                // For web requests, asset() helper is scheme-aware for files in the public symlink.
                return asset('storage/' . $path);
            }
        }

        // For all other disks (S3, custom, etc.), use Storage::url().
        // This assumes these disks are configured to return full URLs or temporary signed URLs as needed.
        return Storage::disk($diskName)->url($path);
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
