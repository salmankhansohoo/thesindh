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
        Schema::create('fonts', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('display_name');
            $table->string('family_name');
            $table->enum('type', ['local', 'uploaded', 'web_font'])->default('local');
            $table->string('file_path')->nullable(); // For local/uploaded fonts
            $table->string('url')->nullable(); // For web fonts (Google Fonts, etc.)
            $table->json('font_files')->nullable(); // Multiple files for different weights/styles
            $table->json('font_variants')->nullable();
            $table->boolean('auto_convert_to_webfont')->default(false);
            $table->json('conversion_options')->nullable();
            $table->json('converted_files')->nullable();
            $table->timestamp('last_converted_at')->nullable();
            $table->enum('conversion_status', ['idle', 'queued', 'processing', 'completed', 'failed'])->default('idle');
            $table->timestamp('conversion_started_at')->nullable();
            $table->timestamp('conversion_completed_at')->nullable();
            $table->text('conversion_error')->nullable();
            $table->json('css_properties')->nullable(); // CSS font properties
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('is_rtl')->default(false);
            $table->string('language')->nullable();
            $table->enum('text_direction', ['ltr', 'rtl', 'auto'])->default('ltr');
            $table->integer('sort_order')->default(0);
            $table->string('preview_text')->default('The quick brown fox jumps over the lazy dog');
            $table->string('sample_text_rtl')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');

            $table->index(['is_active', 'sort_order']);
            $table->unique(['name', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('fonts');
    }
};
