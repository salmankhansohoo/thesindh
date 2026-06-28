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
        Schema::create('ai_provider_configs', function (Blueprint $table) {
            $table->id();
            $table->string('key', 60)->unique();            // e.g. gemini, openai, custom_1
            $table->string('name', 120);                    // Display name
            $table->text('api_key')->nullable();            // Stored encrypted
            $table->string('model', 120)->nullable();       // Selected model
            $table->string('base_url', 255)->nullable();    // Override base URL
            $table->boolean('is_enabled')->default(false);  // Only enabled providers shown on translate panel
            $table->boolean('is_custom')->default(false);   // User-added custom provider
            $table->json('extra')->nullable();              // region, free_tier, etc.
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_provider_configs');
    }
};
