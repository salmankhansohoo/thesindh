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
        Schema::table('content_types', function (Blueprint $table) {
            $table->string('frontend_slug')->nullable()->after('api_id')->comment('Custom slug for frontend URLs');
            $table->string('url_pattern')->nullable()->after('frontend_slug')->comment('URL pattern for frontend entries (e.g., /portfolio/{slug})');
            $table->boolean('is_frontend_enabled')->default(false)->after('is_api_enabled')->comment('Enable frontend display');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('content_types', function (Blueprint $table) {
            $table->dropColumn(['frontend_slug', 'url_pattern', 'is_frontend_enabled']);
        });
    }
};
