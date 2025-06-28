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
        // Drop old page builder tables that have been consolidated
        Schema::dropIfExists('page_builder_pages');
        Schema::dropIfExists('page_content_blocks');
        Schema::dropIfExists('post_content_blocks');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Recreate the old tables (for rollback purposes)
        Schema::create('page_builder_pages', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->json('content')->nullable();
            $table->string('type')->default('page');
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->timestamps();
        });

        Schema::create('page_content_blocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('page_id')->constrained()->onDelete('cascade');
            $table->string('type')->default('html');
            $table->longText('content');
            $table->integer('order')->default(0);
            $table->timestamps();
        });

        Schema::create('post_content_blocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained()->onDelete('cascade');
            $table->string('type')->default('html');
            $table->longText('content');
            $table->integer('order')->default(0);
            $table->timestamps();
        });
    }
};
