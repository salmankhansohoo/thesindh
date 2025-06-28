<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            if (!Schema::hasColumn('media', 'model_type')) {
                $table->string('model_type')->nullable()->after('folder_id');
            }
            if (!Schema::hasColumn('media', 'model_id')) {
                $table->string('model_id')->nullable()->after('model_type');
            }
            if (!Schema::hasColumn('media', 'collection_name')) {
                $table->string('collection_name')->nullable()->after('model_id');
            }
            if (!Schema::hasColumn('media', 'file_name')) {
                $table->string('file_name')->nullable()->after('collection_name');
            }
            if (!Schema::hasColumn('media', 'manipulations')) {
                $table->json('manipulations')->nullable()->after('file_name');
            }
            if (!Schema::hasColumn('media', 'custom_properties')) {
                $table->json('custom_properties')->nullable()->after('manipulations');
            }
            if (!Schema::hasColumn('media', 'generated_conversions')) {
                $table->json('generated_conversions')->nullable()->after('custom_properties');
            }
            if (!Schema::hasColumn('media', 'responsive_images')) {
                $table->json('responsive_images')->nullable()->after('generated_conversions');
            }
            if (!Schema::hasColumn('media', 'order_column')) {
                $table->unsignedInteger('order_column')->nullable()->after('responsive_images')->index();
            }
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            if (Schema::hasColumn('media', 'order_column')) {
                $table->dropIndex(['order_column']);
                $table->dropColumn('order_column');
            }
            $columns = [
                'responsive_images',
                'generated_conversions',
                'custom_properties',
                'manipulations',
                'file_name',
                'collection_name',
                'model_id',
                'model_type',
            ];
            foreach ($columns as $column) {
                if (Schema::hasColumn('media', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
