<?php

namespace App\Services;

use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use App\Models\Media;

class VideoPreviewService
{
    /**
     * Generate a preview thumbnail for a video file
     */
    public function generatePreview(Media $media, string $timeOffset = '00:00:05'): ?string
    {
        try {
            $videoPath = Storage::disk($media->storage_disk ?: 'public')->path((string) $media->path);
            
            if (!file_exists($videoPath)) {
                Log::error("Video file not found: {$videoPath}");
                return null;
            }

            // Create previews directory if it doesn't exist
            $previewDir = 'media/previews';
            Storage::disk('public')->makeDirectory($previewDir);

            // Generate unique preview filename
            $previewFilename = 'preview_' . $media->id . '_' . time() . '.jpg';
            $previewPath = Storage::disk('public')->path($previewDir . '/' . $previewFilename);

            // FFmpeg command to extract frame at specified time
            // Uploads may be crafted playlists (HLS, concat) that point ffmpeg at URLs or other local files:
            // only plain local files may be opened, and ffmpeg never waits for input.
            $command = ['ffmpeg', '-nostdin', '-protocol_whitelist', 'file', '-i', $videoPath, '-ss', (string) $timeOffset, '-vframes', '1', '-q:v', '2', '-y', $previewPath];

            $process = Process::timeout(120)->run($command);
            $returnCode = $process->exitCode();
            $output = explode("\n", trim($process->output()."\n".$process->errorOutput()));

            if ($returnCode !== 0) {
                Log::error("FFmpeg failed to generate preview", [
                    'command' => $command,
                    'output' => $output,
                    'return_code' => $returnCode
                ]);
                return null;
            }

            if (!file_exists($previewPath)) {
                Log::error("Preview file was not created: {$previewPath}");
                return null;
            }

            // Update media record with preview path
            $media->update([
                'preview_path' => $previewDir . '/' . $previewFilename
            ]);

            return $previewDir . '/' . $previewFilename;

        } catch (\Exception $e) {
            Log::error("Error generating video preview", [
                'media_id' => $media->id,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Generate multiple previews at different timestamps
     */
    public function generateMultiplePreviews(Media $media, array $timeOffsets = ['00:00:05', '00:00:15', '00:00:30']): array
    {
        $previews = [];
        
        foreach ($timeOffsets as $index => $timeOffset) {
            $preview = $this->generatePreview($media, $timeOffset);
            if ($preview) {
                $previews[] = $preview;
            }
        }

        return $previews;
    }

    /**
     * Get video information using FFprobe
     */
    public function getVideoInfo(Media $media): ?array
    {
        try {
            $videoPath = Storage::disk($media->storage_disk ?: 'public')->path((string) $media->path);
            
            if (!file_exists($videoPath)) {
                return null;
            }

            $output = Process::timeout(60)
                ->run(['ffprobe', '-v', 'quiet', '-protocol_whitelist', 'file', '-print_format', 'json', '-show_format', '-show_streams', $videoPath])
                ->output();
            $info = json_decode($output, true);

            if (!$info) {
                return null;
            }

            // Extract relevant information
            $videoStream = null;
            $audioStream = null;

            foreach ($info['streams'] ?? [] as $stream) {
                if ($stream['codec_type'] === 'video') {
                    $videoStream = $stream;
                } elseif ($stream['codec_type'] === 'audio') {
                    $audioStream = $stream;
                }
            }

            return [
                'duration' => $info['format']['duration'] ?? null,
                'size' => $info['format']['size'] ?? null,
                'bitrate' => $info['format']['bit_rate'] ?? null,
                'video' => $videoStream ? [
                    'width' => $videoStream['width'] ?? null,
                    'height' => $videoStream['height'] ?? null,
                    'codec' => $videoStream['codec_name'] ?? null,
                    'fps' => $videoStream['r_frame_rate'] ?? null,
                ] : null,
                'audio' => $audioStream ? [
                    'codec' => $audioStream['codec_name'] ?? null,
                    'channels' => $audioStream['channels'] ?? null,
                    'sample_rate' => $audioStream['sample_rate'] ?? null,
                ] : null,
            ];

        } catch (\Exception $e) {
            Log::error("Error getting video info", [
                'media_id' => $media->id,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Check if FFmpeg is available
     */
    public function isFFmpegAvailable(): bool
    {
        $output = shell_exec('ffmpeg -version 2>&1');
        return strpos($output, 'ffmpeg version') !== false;
    }

    /**
     * Check if FFprobe is available
     */
    public function isFFprobeAvailable(): bool
    {
        $output = shell_exec('ffprobe -version 2>&1');
        return strpos($output, 'ffprobe version') !== false;
    }
} 