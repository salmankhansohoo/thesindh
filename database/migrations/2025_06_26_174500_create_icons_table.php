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
        Schema::create('icons', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // e.g., 'activity', 'activity-icon'
            $table->string('display_name'); // e.g., 'Activity', 'Activity Icon'
            $table->string('category')->default('general'); // e.g., 'general', 'navigation', 'media'
            $table->json('metadata')->nullable(); // Additional data like tags, aliases
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            
            $table->index(['category', 'is_active']);
            $table->index('name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('icons');
    }
};
