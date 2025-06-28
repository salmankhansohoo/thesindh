<?php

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
        Schema::table('content_types', function (Blueprint $table) {
            // Category and Tag support
            $table->boolean('supports_categories')->default(false)->after('show_in_content_manager');
            $table->boolean('supports_tags')->default(false)->after('supports_categories');
            
            // Settings for categories and tags
            $table->json('category_settings')->nullable()->after('supports_tags');
            $table->json('tag_settings')->nullable()->after('category_settings');
            
            // Cross-collection relationships
            $table->json('related_content_types')->nullable()->after('tag_settings');
            
            // Advanced filtering and collection settings
            $table->json('filter_settings')->nullable()->after('related_content_types');
            $table->json('collection_settings')->nullable()->after('filter_settings');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('content_types', function (Blueprint $table) {
            $table->dropColumn([
                'supports_categories',
                'supports_tags',
                'category_settings',
                'tag_settings',
                'related_content_types',
                'filter_settings',
                'collection_settings',
            ]);
        });
    }
};
