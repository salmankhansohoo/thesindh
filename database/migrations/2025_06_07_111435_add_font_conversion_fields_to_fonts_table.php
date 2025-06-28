<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('fonts', function (Blueprint $table) {
            $table->json('font_variants')->nullable()->after('font_files');
            $table->boolean('auto_convert_to_webfont')->default(false)->after('font_variants');
            $table->json('conversion_options')->nullable()->after('auto_convert_to_webfont');
            $table->json('converted_files')->nullable()->after('conversion_options');
            $table->timestamp('last_converted_at')->nullable()->after('converted_files');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('fonts', function (Blueprint $table) {
            $table->dropColumn([
                'font_variants',
                'auto_convert_to_webfont',
                'conversion_options',
                'converted_files',
                'last_converted_at'
            ]);
        });
    }
};
