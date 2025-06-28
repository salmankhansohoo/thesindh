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
        Schema::table('posts', function (Blueprint $table) {
            // Add publishing tracking fields
            $table->timestamp('published_at')->nullable()->after('updated_by');
            $table->unsignedBigInteger('published_by')->nullable()->after('published_at');

            // Add soft deletes for trash functionality
            $table->softDeletes()->after('published_by');

            // Modify status enum to include new options
            $table->dropColumn('status');
        });

        // Re-add status column with enhanced options
        Schema::table('posts', function (Blueprint $table) {
            $table->enum('status', ['draft', 'published', 'archived'])->default('draft')->after('slug');
        });

        // Add foreign key for published_by
        Schema::table('posts', function (Blueprint $table) {
            $table->foreign('published_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            // Drop foreign key and new columns
            $table->dropForeign(['published_by']);
            $table->dropColumn(['published_at', 'published_by']);
            $table->dropSoftDeletes();

            // Drop enhanced status column
            $table->dropColumn('status');
        });

        // Restore original status column
        Schema::table('posts', function (Blueprint $table) {
            $table->enum('status', ['draft', 'published'])->default('draft')->after('slug');
        });
    }
};
