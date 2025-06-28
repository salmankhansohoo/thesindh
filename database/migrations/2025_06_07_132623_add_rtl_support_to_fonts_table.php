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
        Schema::table('fonts', function (Blueprint $table) {
            $table->boolean('is_rtl')->default(false)->after('is_active');
            $table->string('language')->nullable()->after('is_rtl');
            $table->enum('text_direction', ['ltr', 'rtl', 'auto'])->default('ltr')->after('language');
            $table->string('sample_text_rtl')->nullable()->after('preview_text');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('fonts', function (Blueprint $table) {
            $table->dropColumn(['is_rtl', 'language', 'text_direction', 'sample_text_rtl']);
        });
    }
};
