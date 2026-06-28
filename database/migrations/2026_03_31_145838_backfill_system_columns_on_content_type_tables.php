<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Ensures every dynamic content-type table has the full set of system columns.
 * Safe to run multiple times — all operations are guarded with hasColumn() checks.
 */
return new class extends Migration
{
    /**
     * The complete set of system columns every content-type table must have,
     * along with a callback that adds the column via Blueprint.
     */
    private function systemColumnDefinitions(): array
    {
        return [
            'status' => function (Blueprint $table) {
                $table->enum('status', ['draft', 'trash', 'published', 'archived'])->default('draft')->after('id');
            },
            'is_featured' => function (Blueprint $table) {
                $table->boolean('is_featured')->default(false)->after('status');
            },
            'view_count' => function (Blueprint $table) {
                $table->unsignedBigInteger('view_count')->default(0)->after('is_featured');
            },
            'comments_override' => function (Blueprint $table) {
                $table->string('comments_override', 16)->nullable()->after('view_count');
            },
            'seo_settings' => function (Blueprint $table) {
                $table->json('seo_settings')->nullable()->after('comments_override');
            },
            'created_by' => function (Blueprint $table) {
                $table->unsignedBigInteger('created_by')->nullable()->after('seo_settings');
            },
            'updated_by' => function (Blueprint $table) {
                $table->unsignedBigInteger('updated_by')->nullable()->after('created_by');
            },
            'published_at' => function (Blueprint $table) {
                $table->timestamp('published_at')->nullable()->after('updated_by');
            },
            'published_by' => function (Blueprint $table) {
                $table->unsignedBigInteger('published_by')->nullable()->after('published_at');
            },
        ];
    }

    public function up(): void
    {
        $definitions = $this->systemColumnDefinitions();

        // Collect all table names from the content_types table (if it exists)
        if (! Schema::hasTable('content_types')) {
            return;
        }

        $tableNames = DB::table('content_types')
            ->whereNotNull('table_name')
            ->where('table_name', '!=', '')
            ->pluck('table_name');

        foreach ($tableNames as $tableName) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            $missing = [];
            foreach ($definitions as $column => $callback) {
                if (! Schema::hasColumn($tableName, $column)) {
                    $missing[$column] = $callback;
                }
            }

            if (empty($missing)) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table) use ($missing) {
                foreach ($missing as $callback) {
                    $callback($table);
                }
            });

            // Add foreign keys separately (Blueprint doesn't allow FK + column in one pass on some drivers)
            foreach (['created_by', 'updated_by', 'published_by'] as $fkCol) {
                if (! isset($missing[$fkCol])) {
                    continue;
                }
                try {
                    Schema::table($tableName, function (Blueprint $table) use ($tableName, $fkCol) {
                        $table->foreign($fkCol)->references('id')->on('users')->onDelete('set null');
                    });
                } catch (\Throwable) {
                    // FK may already exist — safe to ignore
                }
            }

            // Add index on published_at if it was just added
            if (isset($missing['published_at'])) {
                try {
                    Schema::table($tableName, function (Blueprint $table) {
                        $table->index('published_at');
                    });
                } catch (\Throwable) {
                    // Index already exists — safe to ignore
                }
            }
        }
    }

    public function down(): void
    {
        // Intentionally left empty — removing system columns would destroy data.
    }
};
