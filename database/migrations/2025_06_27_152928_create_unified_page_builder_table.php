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
        Schema::create('page_builder_data', function (Blueprint $table) {
            $table->id();
            $table->string('content_type'); // 'page', 'post', 'content-manager'
            $table->unsignedBigInteger('content_id'); // ID of the page/post/content-manager
            $table->string('title')->nullable(); // Builder title
            $table->string('slug')->nullable(); // Builder slug
            $table->json('content')->nullable(); // Builder content/blocks
            $table->json('settings')->nullable(); // Builder settings/metadata
            $table->enum('status', ['draft', 'published'])->default('draft');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            // Indexes for performance
            $table->index(['content_type', 'content_id']);
            $table->index(['content_type', 'status']);
            $table->index('slug');

            // Foreign keys
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('page_builder_data');
    }
};
