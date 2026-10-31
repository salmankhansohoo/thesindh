<?php

use App\Models\ContentType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Adds first_published_at to every content table: the date an entry first went live, which
 * never changes afterwards. Published entries take their current published_at as a start.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('content_types')) {
            return;
        }

        foreach (ContentType::withTrashed()->get() as $contentType) {
            try {
                if (! Schema::hasTable($contentType->table_name)) {
                    continue;
                }

                $contentType->ensureSystemColumns();

                DB::table($contentType->table_name)
                    ->whereNull('first_published_at')
                    ->whereNotNull('published_at')
                    ->where('status', 'published')
                    ->update(['first_published_at' => DB::raw('published_at')]);
            } catch (Throwable $e) {
                Log::error("Could not add first_published_at to {$contentType->table_name}: {$e->getMessage()}");
            }
        }
    }

    public function down(): void
    {
        // Non-destructive: the column may already hold publication history.
    }
};
