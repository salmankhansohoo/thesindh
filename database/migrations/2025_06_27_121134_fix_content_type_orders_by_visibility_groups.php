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
    public function up(): void
    {
        // Fix order values for content types with separate ordering for each visibility group
        $statuses = ['published', 'draft'];
        
        foreach ($statuses as $status) {
            // Fix order for content types that are IN Content Manager (show_in_content_manager = true)
            $inContentManager = DB::table('content_types')
                ->where('status', $status)
                ->where('show_in_content_manager', true)
                ->orderBy('order')
                ->orderBy('name')
                ->get();

            foreach ($inContentManager as $index => $contentType) {
                DB::table('content_types')
                    ->where('id', $contentType->id)
                    ->update(['order' => $index + 1]);
            }

            // Fix order for content types that are OUTSIDE Content Manager (show_in_content_manager = false)
            $outsideContentManager = DB::table('content_types')
                ->where('status', $status)
                ->where('show_in_content_manager', false)
                ->orderBy('order')
                ->orderBy('name')
                ->get();

            foreach ($outsideContentManager as $index => $contentType) {
                DB::table('content_types')
                    ->where('id', $contentType->id)
                    ->update(['order' => $index + 1]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reset all order values to 0
        DB::table('content_types')->update(['order' => 0]);
    }
};
