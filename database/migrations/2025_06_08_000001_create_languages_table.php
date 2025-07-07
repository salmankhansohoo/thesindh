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
        Schema::create('languages', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // English, Sindhi, Urdu, etc.
            $table->string('native_name'); // English, سنڌي, اردو, etc.
            $table->string('code', 5)->unique(); // en, sd, ur, etc.
            $table->string('locale', 10)->unique(); // en_US, sd_PK, ur_PK, etc.
            $table->string('flag_emoji')->nullable(); // 🇺🇸, 🇵🇰, etc.
            $table->string('flag_icon')->nullable(); // Path to flag image
            $table->boolean('is_rtl')->default(false);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_admin_active')->default(true);
            $table->boolean('is_frontend_active')->default(false);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_admin_default')->default(false);
            $table->boolean('is_frontend_default')->default(false);
            $table->string('frontend_font_family')->nullable();
            $table->string('frontend_body_font_family')->nullable();
            $table->string('frontend_heading_font_family')->nullable();
            $table->integer('sort_order')->default(0);
            $table->json('meta')->nullable(); // Additional language metadata
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');

            $table->index(['is_active', 'sort_order']);
            $table->index(['is_default']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('languages');
    }
};
