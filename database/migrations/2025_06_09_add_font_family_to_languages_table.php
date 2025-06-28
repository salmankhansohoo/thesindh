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
        Schema::table('languages', function (Blueprint $table) {
            $table->string('frontend_font_family')->nullable()->after('is_frontend_default');
            $table->string('frontend_body_font_family')->nullable()->after('frontend_font_family');
            $table->string('frontend_heading_font_family')->nullable()->after('frontend_body_font_family');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('languages', function (Blueprint $table) {
            $table->dropColumn([
                'frontend_font_family',
                'frontend_body_font_family',
                'frontend_heading_font_family'
            ]);
        });
    }
};
