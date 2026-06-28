<?php

use App\Models\ContentType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (ContentType::query()->where('kind', 'collection')->get() as $contentType) {
            $tableName = $contentType->table_name;
            if (! Schema::hasTable($tableName) || Schema::hasColumn($tableName, 'comments_override')) {
                continue;
            }
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                if (Schema::hasColumn($tableName, 'view_count')) {
                    $table->string('comments_override', 16)->nullable()->after('view_count');
                } elseif (Schema::hasColumn($tableName, 'is_featured')) {
                    $table->string('comments_override', 16)->nullable()->after('is_featured');
                } elseif (Schema::hasColumn($tableName, 'status')) {
                    $table->string('comments_override', 16)->nullable()->after('status');
                } else {
                    $table->string('comments_override', 16)->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        foreach (ContentType::query()->where('kind', 'collection')->get() as $contentType) {
            $tableName = $contentType->table_name;
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'comments_override')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropColumn('comments_override');
                });
            }
        }
    }
};
