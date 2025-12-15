<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
    {
        // This migration previously fixed content type orders by visibility groups and status.
        // All logic has been removed as those columns no longer exist.
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reset all order values to 0
        DB::table('content_types')->update(['order' => 0]);

        Schema::table('content_types', function (Blueprint $table) {
            if (Schema::hasColumn('content_types', 'show_in_content_manager')) {
                $table->dropColumn('show_in_content_manager');
            }
        });
    }
};
