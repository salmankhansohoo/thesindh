<?php

namespace App\Console\Commands;

use App\Models\Media;
use App\Services\VideoPreviewService;
use Illuminate\Console\Command;

class GenerateVideoPreviews extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'media:generate-video-previews {--force : Force regenerate existing previews}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate video preview thumbnails for existing video files';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $videoService = new VideoPreviewService();

        // Check if FFmpeg is available
        if (!$videoService->isFFmpegAvailable()) {
            $this->error('FFmpeg is not available. Please install FFmpeg to generate video previews.');
            return 1;
        }

        $this->info('Checking for video files...');

        // Get video files
        $query = Media::where('mime_type', 'like', 'video/%');
        
        if (!$this->option('force')) {
            $query->whereNull('preview_path');
        }

        $videos = $query->get();

        if ($videos->isEmpty()) {
            $this->info('No video files found that need preview generation.');
            return 0;
        }

        $this->info("Found {$videos->count()} video files to process.");

        $bar = $this->output->createProgressBar($videos->count());
        $bar->start();

        $successCount = 0;
        $errorCount = 0;

        foreach ($videos as $video) {
            try {
                $previewPath = $videoService->generatePreview($video);
                
                if ($previewPath) {
                    $successCount++;
                    $this->line("\n✓ Generated preview for: {$video->name}");
                } else {
                    $errorCount++;
                    $this->line("\n✗ Failed to generate preview for: {$video->name}");
                }
            } catch (\Exception $e) {
                $errorCount++;
                $this->line("\n✗ Error processing {$video->name}: {$e->getMessage()}");
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $this->info("Video preview generation completed!");
        $this->info("✓ Successfully generated: {$successCount}");
        $this->info("✗ Failed: {$errorCount}");

        return 0;
    }
}
