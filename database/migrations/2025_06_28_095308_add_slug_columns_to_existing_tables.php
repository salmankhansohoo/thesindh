<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Get all content types and their tables
        $contentTypes = DB::table('content_types')->get();
        
        foreach ($contentTypes as $contentType) {
            $tableName = $contentType->table_name;
            
            if (Schema::hasTable($tableName)) {
                // Add slug column if it doesn't exist
                if (!Schema::hasColumn($tableName, 'slug')) {
                    Schema::table($tableName, function (Blueprint $table) {
                        $table->string('slug')->nullable()->unique()->after('title');
                        $table->index('slug');
                    });
                }
                
                // Generate slugs for existing records
                $this->generateSlugsForTable($tableName, $contentType->api_id);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remove slug column from all content type tables
        $contentTypes = DB::table('content_types')->get();
        
        foreach ($contentTypes as $contentType) {
            $tableName = $contentType->table_name;
            
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'slug')) {
                Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                    // Drop index if it exists
                    $indexName = $tableName . '_slug_index';
                    if (Schema::hasIndex($tableName, $indexName)) {
                        $table->dropIndex($indexName);
                    }
                    $table->dropColumn('slug');
                });
            }
        }
    }

    /**
     * Generate slugs for existing records in a table
     */
    private function generateSlugsForTable(string $tableName, string $contentTypeApiId): void
    {
        $records = DB::table($tableName)->whereNull('slug')->get();
        
        foreach ($records as $record) {
            $slug = $this->generateSlug($record->title ?? $record->id, $tableName, $record->id);
            
            DB::table($tableName)
                ->where('id', $record->id)
                ->update(['slug' => $slug]);
        }
    }

    /**
     * Generate a unique slug from a title
     */
    private function generateSlug(string $title, string $tableName, int $recordId): string
    {
        $baseSlug = Str::slug($title);
        $slug = $baseSlug;
        $counter = 1;

        // Check if slug already exists (excluding current record)
        while (DB::table($tableName)
                ->where('slug', $slug)
                ->where('id', '!=', $recordId)
                ->exists()) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }

        return $slug;
    }
};
