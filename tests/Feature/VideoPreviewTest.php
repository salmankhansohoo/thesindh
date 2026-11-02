<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Services\VideoPreviewService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class VideoPreviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_video_preview_service_can_check_ffmpeg_availability()
    {
        $service = new VideoPreviewService();
        $isAvailable = $service->isFFmpegAvailable();
        
        // This test will pass regardless of FFmpeg availability
        // It just ensures the method doesn't throw an error
        $this->assertIsBool($isAvailable);
    }

    public function test_media_model_has_video_preview_methods()
    {
        $media = Media::factory()->create([
            'mime_type' => 'video/mp4',
            'path' => 'media/test-video.mp4',
        ]);

        $this->assertTrue($media->isVideo());
        $this->assertFalse($media->hasPreview());
        $this->assertNull($media->preview_url);
    }

    public function test_video_preview_url_is_generated_correctly()
    {
        $media = Media::factory()->create([
            'mime_type' => 'video/mp4',
            'path' => 'media/test-video.mp4',
            'preview_path' => 'media/previews/preview_1_1234567890.jpg',
        ]);

        $this->assertTrue($media->hasPreview());
        $this->assertNotNull($media->preview_url);
        $this->assertStringContainsString('preview_1_1234567890.jpg', $media->preview_url);
    }

    public function test_video_info_can_be_stored_and_retrieved()
    {
        $videoInfo = [
            'duration' => 120.5,
            'video' => [
                'width' => 1920,
                'height' => 1080,
                'codec' => 'h264',
            ],
            'audio' => [
                'codec' => 'aac',
                'channels' => 2,
            ],
        ];

        $media = Media::factory()->create([
            'mime_type' => 'video/mp4',
            'custom_properties' => [
                'video_info' => $videoInfo,
            ],
        ]);

        $retrievedInfo = $media->getVideoInfo();
        $this->assertEquals($videoInfo, $retrievedInfo);
    }

    /** Milestone 1.8 (M-29): ffmpeg and ffprobe may only open plain local files. */
    public function test_ffmpeg_and_ffprobe_only_open_local_files(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/clip.mp4', 'not really a video');
        Process::fake();
        $media = Media::factory()->create(['mime_type' => 'video/mp4', 'path' => 'media/clip.mp4', 'storage_disk' => 'public']);

        (new VideoPreviewService())->generatePreview($media);
        (new VideoPreviewService())->getVideoInfo($media);

        Process::assertRan(fn ($process) => $process->command[0] === 'ffmpeg'
            && array_slice($process->command, 1, 3) === ['-nostdin', '-protocol_whitelist', 'file']);
        Process::assertRan(fn ($process) => $process->command[0] === 'ffprobe'
            && in_array('-protocol_whitelist', $process->command, true));
    }
}
