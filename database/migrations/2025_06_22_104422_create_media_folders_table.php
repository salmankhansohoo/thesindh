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
        if (!Schema::hasTable('media_folders')) {
            Schema::create('media_folders', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->foreignId('parent_id')->nullable()->constrained('media_folders')->onDelete('cascade');
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('path')->nullable(); // e.g., folder1/subfolder2
                $table->timestamps();
            });
        } else {
            Schema::table('media_folders', function (Blueprint $table) {
                if (!Schema::hasColumn('media_folders', 'name')) {
                    $table->string('name');
                }
                if (!Schema::hasColumn('media_folders', 'parent_id')) {
                    $table->foreignId('parent_id')->nullable()->constrained('media_folders')->onDelete('cascade');
                }
                if (!Schema::hasColumn('media_folders', 'user_id')) {
                    $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                }
                if (!Schema::hasColumn('media_folders', 'path')) {
                    $table->string('path')->nullable();
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media_folders');
    }
};
