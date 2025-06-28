<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('media_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->json('value');
            $table->text('description')->nullable();
            $table->string('group')->default('general');
            $table->boolean('is_public')->default(false);
            $table->timestamps();
        });

        // Insert default media settings
        DB::table('media_settings')->insert([
            [
                'key' => 'responsive_friendly_upload',
                'value' => json_encode(true),
                'description' => 'Enable responsive friendly upload',
                'group' => 'upload',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'size_optimization',
                'value' => json_encode(true),
                'description' => 'Enable automatic size optimization',
                'group' => 'optimization',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'auto_orientation',
                'value' => json_encode(true),
                'description' => 'Enable automatic image orientation correction',
                'group' => 'optimization',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'max_file_size',
                'value' => json_encode(10),
                'description' => 'Maximum file size in MB',
                'group' => 'upload',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'allowed_file_types',
                'value' => json_encode(['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'pdf', 'doc', 'docx', 'mp4', 'mp3']),
                'description' => 'Allowed file types for upload',
                'group' => 'upload',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'image_quality',
                'value' => json_encode(85),
                'description' => 'Image compression quality (1-100)',
                'group' => 'optimization',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'generate_thumbnails',
                'value' => json_encode(true),
                'description' => 'Automatically generate thumbnails',
                'group' => 'optimization',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'thumbnail_sizes',
                'value' => json_encode([
                    'small' => ['width' => 150, 'height' => 150],
                    'medium' => ['width' => 300, 'height' => 300],
                    'large' => ['width' => 800, 'height' => 600],
                ]),
                'description' => 'Thumbnail size configurations',
                'group' => 'optimization',
                'is_public' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media_settings');
    }
};
