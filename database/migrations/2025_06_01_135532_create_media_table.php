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
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->unsignedBigInteger('folder_id')->nullable()->index();
            $table->string('model_type')->nullable();
            $table->string('model_id')->nullable();
            $table->string('collection_name')->nullable();
            $table->string('name');
            $table->string('original_name');
            $table->string('file_name')->nullable();
            $table->string('extension');
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('size');
            $table->integer('width')->nullable();
            $table->integer('height')->nullable();
            $table->string('storage_disk')->index();
            $table->string('path');
            $table->string('title')->nullable();
            $table->text('alt')->nullable();
            $table->text('caption')->nullable();
            $table->json('manipulations')->nullable();
            $table->json('custom_properties')->nullable();
            $table->json('generated_conversions')->nullable();
            $table->json('responsive_images')->nullable();
            $table->unsignedInteger('order_column')->nullable()->index();
            $table->timestamps();

            $table->index(['uuid', 'storage_disk']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
