<?php

namespace App\Traits;

use App\Models\GlobalSetting; // Import the GlobalSetting model
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver as GdDriver;

trait FileUploadTrait
{
    /**
     * Determine the storage disk to use.
     *
     * @param string|null $diskPreference User's preferred disk.
     * @return string The disk to use.
     */
    protected function determineStorageDisk(?string $diskPreference = null): string
    {
        if ($diskPreference === 'local') {
            // Treat 'local' preference as 'public' for web accessibility
            // as 'local' disk files are typically not directly accessible via URL.
            return 'public';
        }
        // If a specific disk is preferred and valid (exists in filesystems.php config), use it.
        if ($diskPreference && array_key_exists($diskPreference, config('filesystems.disks'))) {
            return $diskPreference;
        }
        // Use the GlobalSetting model to get the default storage disk
        return GlobalSetting::getSetting('default_storage_disk', config('filesystems.default'));
    }

    /**
     * Upload a file and return its details.
     *
     * @param UploadedFile $file The file to upload.
     * @param string|null $preferredDisk The user's preferred disk to store the file on.
     * @param string|null $collection The collection name.
     * @param string $basePath The base path for uploads, e.g., 'uploads'.
     * @param int|null $folderId The ID of the folder to associate the media with.
     * @return array|false An array of media attributes or false on failure.
     */
    protected function uploadFile(UploadedFile $file, ?string $preferredDisk = null, ?string $collection = 'default', string $basePath = 'uploads', ?int $folderId = null): array|false
    {
        $currentDisk = $this->determineStorageDisk($preferredDisk);
        try {
            $originalName = $file->getClientOriginalName();
            $mimeType = $file->getMimeType();
            $extension = $file->getClientOriginalExtension();
            // Sanitize filename and ensure it has an extension
            $sanitizedFileName = Str::slug(pathinfo($originalName, PATHINFO_FILENAME));
            if (empty($sanitizedFileName)) $sanitizedFileName = Str::random(10); // handle cases where original name is just an extension or empty
            $sanitizedFileName .= '.' . $extension;

            $category = $this->getCategoryFromMimeType($mimeType);
            $datePath = now()->format('Y/m/d');
            $path = "{$basePath}/{$datePath}/{$category}/{$sanitizedFileName}";

            // Ensure unique filename if it already exists
            $counter = 1;
            $baseNameForUniqueness = Str::slug(pathinfo($originalName, PATHINFO_FILENAME));
            if (empty($baseNameForUniqueness)) $baseNameForUniqueness = Str::random(10);

            while (Storage::disk($currentDisk)->exists($path)) {
                $sanitizedFileName = $baseNameForUniqueness . '-' . $counter . '.' . $extension;
                $path = "{$basePath}/{$datePath}/{$category}/{$sanitizedFileName}";
                $counter++;
            }

            $file->storeAs(dirname($path), basename($path), $currentDisk);

            // Generate a UUID for the media
            $uuid = (string) Str::uuid();
            
            $mediaData = [
                'uuid' => $uuid,
                'model_type' => 'App\\Models\\User', // Default to User model
                'model_id' => auth()->id() ?? 1,     // Current user or fallback to ID 1
                'original_name' => $originalName,
                'name' => $sanitizedFileName,
                'file_name' => $sanitizedFileName,
                'extension' => $extension,
                'mime_type' => $mimeType,
                'path' => $path,
                'storage_disk' => $currentDisk,
                'collection_name' => $collection,
                'size' => $file->getSize(),
                'width' => null,
                'height' => null,
                'folder_id' => $folderId,
                'manipulations' => json_encode([]),
                'custom_properties' => json_encode([]),
                'generated_conversions' => json_encode([]),
                'responsive_images' => json_encode([]),
                'order_column' => 1,
            ];

            if (Str::startsWith($mimeType, 'image/')) {
                try {
                    $imagePath = Storage::disk($currentDisk)->path($path);
                    $manager = new ImageManager(new GdDriver());
                    $image = $manager->read($imagePath);
                    $mediaData['width'] = $image->width();
                    $mediaData['height'] = $image->height();
                } catch (\Exception $e) {
                    logger()->error("FileUploadTrait: Failed to get image dimensions for {$path} on disk {$currentDisk}: " . $e->getMessage());
                }
            }
            return $mediaData;
        } catch (\Exception $e) {
            logger()->error("FileUploadTrait: File upload failed for {$originalName}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Upload a file from a URL and return its details.
     *
     * @param string $url The URL to download the file from.
     * @param string|null $preferredDisk The user's preferred disk to store the file on.
     * @param string|null $collection The collection name.
     * @param string $basePath The base path for uploads, e.g., 'uploads'.
     * @param int|null $folderId The ID of the folder to associate the media with.
     * @return array|false An array of media attributes or false on failure.
     */
    protected function uploadFileFromUrl(string $url, ?string $preferredDisk = null, ?string $collection = 'default', string $basePath = 'uploads', ?int $folderId = null): array|false
    {
        $currentDisk = $this->determineStorageDisk($preferredDisk);
        try {
            $contents = @file_get_contents($url);
            if ($contents === false) {
                logger()->error("FileUploadTrait: Could not download file from URL {$url}.");
                return false;
            }

            $originalName = basename(parse_url($url, PHP_URL_PATH)); // Get a cleaner original name from URL
            $tempPath = tempnam(sys_get_temp_dir(), 'media_url_upload');
            file_put_contents($tempPath, $contents);

            $mimeType = mime_content_type($tempPath);
            $pathInfo = pathinfo($originalName);
            $filenameWithoutExtension = Str::slug($pathInfo['filename'] ?? 'file');
            if (empty($filenameWithoutExtension)) $filenameWithoutExtension = Str::random(10);
            $extension = $pathInfo['extension'] ?? $this->getExtensionFromMimeType($mimeType);
            if (empty($extension)) $extension = 'bin'; // Default extension if cannot be determined
            $sanitizedFileName = $filenameWithoutExtension . '.' . $extension;

            $category = $this->getCategoryFromMimeType($mimeType);
            $datePath = now()->format('Y/m/d');
            $path = "{$basePath}/{$datePath}/{$category}/{$sanitizedFileName}";

            $counter = 1;
            $baseNameForUniqueness = $filenameWithoutExtension;

            while (Storage::disk($currentDisk)->exists($path)) {
                $sanitizedFileName = $baseNameForUniqueness . '-' . $counter . '.' . $extension;
                $path = "{$basePath}/{$datePath}/{$category}/{$sanitizedFileName}";
                $counter++;
            }

            Storage::disk($currentDisk)->put($path, $contents);

            // Generate a UUID for the media from URL
            $uuid = (string) Str::uuid();
            
            $mediaData = [
                'uuid' => $uuid,
                'model_type' => 'App\\Models\\User', // Default to User model
                'model_id' => auth()->id() ?? 1,     // Current user or fallback to ID 1
                'original_name' => $originalName,
                'name' => $sanitizedFileName,
                'file_name' => $sanitizedFileName,
                'extension' => $extension,
                'mime_type' => $mimeType,
                'path' => $path,
                'storage_disk' => $currentDisk,
                'collection_name' => $collection,
                'size' => filesize($tempPath),
                'width' => null,
                'height' => null,
                'folder_id' => $folderId,
                'manipulations' => json_encode([]),
                'custom_properties' => json_encode([]),
                'generated_conversions' => json_encode([]),
                'responsive_images' => json_encode([]),
                'order_column' => 1,
            ];

            if (Str::startsWith($mimeType, 'image/')) {
                try {
                    $manager = new ImageManager(new GdDriver());
                    $image = $manager->read($tempPath);
                    $mediaData['width'] = $image->width();
                    $mediaData['height'] = $image->height();
                } catch (\Exception $e) {
                    logger()->error("FileUploadTrait: Failed to get image dimensions for URL {$url} (temp: {$tempPath}): " . $e->getMessage());
                }
            }

            unlink($tempPath);
            return $mediaData;
        } catch (\Exception $e) {
            logger()->error("FileUploadTrait: File upload from URL failed for {$url}: " . $e->getMessage());
            if (isset($tempPath) && file_exists($tempPath)) {
                unlink($tempPath);
            }
            return false;
        }
    }

    /**
     * Get the category based on MIME type.
     */
    protected function getCategoryFromMimeType(string $mimeType): string
    {
        if (Str::startsWith($mimeType, 'image/')) {
            return 'images';
        }
        if (Str::startsWith($mimeType, 'video/')) {
            return 'videos';
        }
        if (Str::startsWith($mimeType, 'audio/')) {
            return 'audio';
        }
        if ($mimeType === 'application/pdf') {
            return 'documents';
        }
        if (in_array($mimeType, ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])) {
            return 'documents';
        }
        if (in_array($mimeType, ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])) {
            return 'documents';
        }
        if (in_array($mimeType, ['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])) {
            return 'documents';
        }
        if ($mimeType === 'text/plain') {
            return 'documents';
        }
        if ($mimeType === 'application/zip' || $mimeType === 'application/x-rar-compressed') {
            return 'archives';
        }
        return 'others';
    }

    /**
     * Get the file extension from MIME type.
     */
    protected function getExtensionFromMimeType(string $mimeType): string
    {
        // Simple map, can be expanded
        $mimeMap = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp',
            'image/svg+xml' => 'svg',
            'application/pdf' => 'pdf',
            'text/plain' => 'txt',
            // Add more mappings as needed
        ];
        return $mimeMap[$mimeType] ?? 'bin'; // Default to 'bin' if no mapping found
    }
}
