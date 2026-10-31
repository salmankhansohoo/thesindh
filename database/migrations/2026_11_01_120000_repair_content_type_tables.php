<?php

use App\Models\ContentType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Bring every content table up to the current system columns (is_featured, view_count,
 * comments_override) and create the table for any content type that never got one.
 *
 * The March 2026 backfills ran before the History, Culture and Geography tables existed,
 * so those tables never received the columns. Safe to run more than once.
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
                if (Schema::hasTable($contentType->table_name)) {
                    $contentType->ensureSystemColumns();
                } elseif (! $contentType->trashed()) {
                    $contentType->createDynamicTable();
                }
            } catch (Throwable $e) {
                Log::error("Could not repair content table {$contentType->table_name}: {$e->getMessage()}");
            }
        }
    }

    public function down(): void
    {
        // Non-destructive: added columns and tables may already hold content.
    }
};
