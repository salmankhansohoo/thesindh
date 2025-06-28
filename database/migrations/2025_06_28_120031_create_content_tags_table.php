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
        Schema::create('content_tags', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('tag_id');
            $table->string('taggable_type'); // Manual polymorphic columns
            $table->unsignedBigInteger('taggable_id');
            $table->string('content_type')->nullable(); // Store the content type for filtering
            $table->timestamps();

            // Foreign key constraints
            $table->foreign('tag_id')->references('id')->on('tags')->onDelete('cascade');
            
            // Indexes for performance
            $table->index(['taggable_type', 'taggable_id']);
            $table->index(['content_type', 'tag_id']);
            $table->index(['taggable_type', 'content_type']);
            
            // Prevent duplicate relationships
            $table->unique(['tag_id', 'taggable_type', 'taggable_id'], 'unique_content_tag');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_tags');
    }
};
