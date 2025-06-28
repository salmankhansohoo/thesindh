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
        Schema::table('user_permissions', function (Blueprint $table) {
            $table->unsignedBigInteger('assigned_by')->nullable()->after('expires_at');

            // Add foreign key constraint
            $table->foreign('assigned_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_permissions', function (Blueprint $table) {
            // Drop foreign key constraint first
            $table->dropForeign(['assigned_by']);

            // Drop column
            $table->dropColumn('assigned_by');
        });
    }
};
