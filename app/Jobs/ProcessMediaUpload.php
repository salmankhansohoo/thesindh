<?php

namespace App\Jobs;

use App\Models\Media;
use App\Models\MediaSetting;
use App\Services\VideoPreviewService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ProcessMediaUpload implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $timeout = 300; // 5 minutes
    public $tries = 3;

    protected $mediaId;
    protected $filePath;
    protected $mimeType;

    /**
     * Create a new job instance.
     */
    public function __construct($mediaId, $filePath, $mimeType)
    {
        $this->mediaId = $mediaId;
        $this->filePath = $filePath;
        $this->mimeType = $mimeType;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $media = Media::find($this->mediaId);
        if (!$media) {
            return;
        }

        try {
            $settings = array_merge(
                MediaSetting::getUploadSettings(),
                MediaSetting::getOptimizationSettings()
            );

            // Process image if it's an image (but not SVG)
            if (str_starts_with($this->mimeType, 'image/') && $this->mimeType !== 'image/svg+xml') {
                $this->processImage($media, $settings);
            }

            // Process video if it's a video
            if (str_starts_with($this->mimeType, 'video/')) {
                $this->processVideo($media, $settings);
            }

            // Update media status to processed
            $media->update([
                'custom_properties' => array_merge($media->custom_properties ?? [], [
                    'processed' => true,
                    'processed_at' => now()->toISOString(),
                ])
            ]);

        } catch (\Exception $e) {
            // Log error and mark as failed
            \Log::error('Media processing failed for ID: ' . $this->mediaId, [
                'error' => $e->getMessage(),
                'file' => $this->filePath
            ]);

            $media->update([
                'custom_properties' => array_merge($media->custom_properties ?? [], [
                    'processing_failed' => true,
                    'error' => $e->getMessage(),
                    'failed_at' => now()->toISOString(),
                ])
            ]);

            throw $e; // Re-throw to trigger retry
        }
    }

    /**
     * Process image file (optimization, thumbnails, etc.)
     */
    protected function processImage(Media $media, array $settings): void
    {
        $fullPath = Storage::disk('public')->path($this->filePath);
        
        if (!file_exists($fullPath)) {
            throw new \Exception('File not found: ' . $fullPath);
        }

        $manager = new ImageManager(new Driver());
        $image = $manager->read($fullPath);

        // Update dimensions
        $media->update([
            'width' => $image->width(),
            'height' => $image->height(),
        ]);

        // Apply optimization if enabled
        if ($settings['size_optimization'] ?? false) {
            $image->save($fullPath, $settings['image_quality'] ?? 85);
        }

        // Generate thumbnails if enabled
        if ($settings['generate_thumbnails'] ?? false) {
            $this->generateThumbnails($this->filePath, $image, $settings['thumbnail_sizes'] ?? []);
        }
    }

    /**
     * Process video file (preview generation, metadata extraction)
     */
    protected function processVideo(Media $media, array $settings): void
    {
        $videoService = new VideoPreviewService();

        // Check if FFmpeg is available
        if (!$videoService->isFFmpegAvailable()) {
            \Log::warning('FFmpeg not available, skipping video processing for media ID: ' . $this->mediaId);
            return;
        }

        try {
            // Generate video preview
            if ($settings['generate_video_previews'] ?? true) {
                $previewPath = $videoService->generatePreview($media);
                if ($previewPath) {
                    \Log::info('Video preview generated successfully', [
                        'media_id' => $this->mediaId,
                        'preview_path' => $previewPath
                    ]);
                }
            }

            // Extract video information
            if ($settings['extract_video_metadata'] ?? true) {
                $videoInfo = $videoService->getVideoInfo($media);
                if ($videoInfo) {
                    $media->update([
                        'custom_properties' => array_merge($media->custom_properties ?? [], [
                            'video_info' => $videoInfo
                        ])
                    ]);

                    // Update dimensions if available
                    if (isset($videoInfo['video']['width']) && isset($videoInfo['video']['height'])) {
                        $media->update([
                            'width' => $videoInfo['video']['width'],
                            'height' => $videoInfo['video']['height'],
                        ]);
                    }
                }
            }

        } catch (\Exception $e) {
            \Log::error('Video processing failed', [
                'media_id' => $this->mediaId,
                'error' => $e->getMessage()
            ]);
            // Don't throw here, as video processing is optional
        }
    }

    /**
     * Generate thumbnails for an image.
     */
    protected function generateThumbnails(string $originalPath, $image, array $sizes): array
    {
        $thumbnails = [];
        $basePath = dirname($originalPath);
        $filename = pathinfo($originalPath, PATHINFO_FILENAME);
        $extension = pathinfo($originalPath, PATHINFO_EXTENSION);
        $manager = new ImageManager(new Driver());

        foreach ($sizes as $size => $dimensions) {
            $thumbnailName = "{$filename}_{$size}.{$extension}";
            $thumbnailPath = "{$basePath}/thumbnails/{$thumbnailName}";

            $thumbnail = clone $image;
            $thumbnail->resize($dimensions['width'], $dimensions['height']);

            // Ensure thumbnails directory exists
            Storage::disk('public')->makeDirectory(dirname($thumbnailPath));

            $thumbnail->save(Storage::disk('public')->path($thumbnailPath));
            $thumbnails[$size] = $thumbnailPath;
        }

        // Update media with thumbnail paths
        $media = Media::find($this->mediaId);
        if ($media) {
            $media->update([
                'generated_conversions' => $thumbnails
            ]);
        }

        return $thumbnails;
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        $media = Media::find($this->mediaId);
        if ($media) {
            $media->update([
                'custom_properties' => array_merge($media->custom_properties ?? [], [
                    'processing_failed' => true,
                    'error' => $exception->getMessage(),
                    'failed_at' => now()->toISOString(),
                ])
            ]);
        }

        \Log::error('Media processing job failed permanently', [
            'media_id' => $this->mediaId,
            'error' => $exception->getMessage()
        ]);
    }
} 