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
        // Fix order values for content types
        $contentTypes = DB::table('content_types')
            ->orderBy('created_at')
            ->get();

        foreach ($contentTypes as $index => $contentType) {
            DB::table('content_types')
                ->where('id', $contentType->id)
                ->update(['order' => $index + 1]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reset all orders to 0
        DB::table('content_types')->update(['order' => 0]);
    }
};
