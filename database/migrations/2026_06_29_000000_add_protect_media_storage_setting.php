<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::table('media_settings')->where('key', 'protect_media_storage')->exists()) {
            return;
        }

        DB::table('media_settings')->insert([
            'key' => 'protect_media_storage',
            'value' => json_encode(true),
            'description' => 'Require authentication or a signed URL to access media library files',
            'group' => 'security',
            'is_public' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        DB::table('media_settings')->where('key', 'protect_media_storage')->delete();
    }
};
