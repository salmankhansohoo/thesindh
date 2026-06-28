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
            if (Schema::hasTable($tableName) && ! Schema::hasColumn($tableName, 'is_featured')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->boolean('is_featured')->default(false)->after('status');
                    $table->index('is_featured');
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
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'is_featured')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropIndex(['is_featured']);
                    $table->dropColumn('is_featured');
                });
            }
        }
    }
};
