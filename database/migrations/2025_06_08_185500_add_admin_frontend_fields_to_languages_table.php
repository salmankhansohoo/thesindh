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
            $table->boolean('is_admin_active')->default(true)->after('is_active');
            $table->boolean('is_frontend_active')->default(false)->after('is_admin_active');
            $table->boolean('is_admin_default')->default(false)->after('is_default');
            $table->boolean('is_frontend_default')->default(false)->after('is_admin_default');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('languages', function (Blueprint $table) {
            $table->dropColumn(['is_admin_active', 'is_frontend_active', 'is_admin_default', 'is_frontend_default']);
        });
    }
};
