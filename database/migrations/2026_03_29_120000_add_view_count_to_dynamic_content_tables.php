<?php

use App\Models\ContentType;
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
        $contentTypes = ContentType::all();
        foreach ($contentTypes as $contentType) {
            $tableName = $contentType->table_name;
            if (Schema::hasTable($tableName) && ! Schema::hasColumn($tableName, 'view_count')) {
                Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                    if (Schema::hasColumn($tableName, 'is_featured')) {
                        $table->unsignedBigInteger('view_count')->default(0)->after('is_featured');
                    } elseif (Schema::hasColumn($tableName, 'status')) {
                        $table->unsignedBigInteger('view_count')->default(0)->after('status');
                    } else {
                        $table->unsignedBigInteger('view_count')->default(0);
                    }
                    $table->index('view_count');
                });
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $contentTypes = ContentType::all();
        foreach ($contentTypes as $contentType) {
            $tableName = $contentType->table_name;
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'view_count')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropIndex(['view_count']);
                    $table->dropColumn('view_count');
                });
            }
        }
    }
};
