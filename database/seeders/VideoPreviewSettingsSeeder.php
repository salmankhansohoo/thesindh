<?php

namespace Database\Seeders;

use App\Models\MediaSetting;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class VideoPreviewSettingsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Video preview settings
        MediaSetting::set(
            'generate_video_previews',
            true,
            'Generate video preview thumbnails automatically',
            'optimization'
        );

        MediaSetting::set(
            'extract_video_metadata',
            true,
            'Extract video metadata (duration, dimensions, codec, etc.)',
            'optimization'
        );

        MediaSetting::set(
            'video_preview_time_offset',
            '00:00:05',
            'Time offset for video preview generation (HH:MM:SS)',
            'optimization'
        );

        MediaSetting::set(
            'video_preview_quality',
            2,
            'Video preview quality (1-31, lower is better)',
            'optimization'
        );

        MediaSetting::set(
            'allowed_video_types',
            ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', 'm4v', '3gp', 'ogv'],
            'Allowed video file types for upload',
            'upload'
        );

        $this->command->info('Video preview settings seeded successfully!');
    }
}
