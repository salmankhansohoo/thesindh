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
        Schema::create('content_types', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // Display name: "Articles", "Products"
            $table->string('api_id')->unique(); // API identifier: "articles", "products"
            $table->string('singular_name'); // Singular form: "Article", "Product"
            $table->string('plural_name'); // Plural form: "Articles", "Products"
            $table->enum('kind', ['collection', 'single'])->default('collection'); // Collection or Single type
            $table->string('table_name')->unique(); // Dynamic table name: "content_articles"
            $table->text('description')->nullable();
            $table->json('options')->nullable(); // Additional options (draft/publish, timestamps, etc.)
            $table->json('fields')->nullable(); // Field definitions
            $table->string('icon')->nullable();
            $table->boolean('is_translatable')->default(false);
            $table->boolean('is_published')->default(true);
            $table->boolean('is_api_enabled')->default(false);
            $table->string('frontend_slug')->nullable()->comment('Custom slug for frontend URLs');
            $table->string('url_pattern')->nullable()->comment('URL pattern for frontend entries (e.g., /portfolio/{slug})');
            $table->boolean('is_frontend_enabled')->default(false)->comment('Enable frontend display');
            $table->boolean('pagebuilder_enabled')->default(false);
            $table->integer('order')->default(0);
            $table->boolean('supports_categories')->default(false);
            $table->boolean('supports_tags')->default(false);
            $table->json('category_settings')->nullable();
            $table->json('tag_settings')->nullable();
            $table->json('related_content_types')->nullable();
            $table->json('filter_settings')->nullable();
            $table->json('collection_settings')->nullable();
            $table->boolean('is_system')->default(false)->comment('Whether this is a system content type (non-deletable)');
            $table->timestamp('published_at')->nullable();
            $table->bigInteger('published_by')->unsigned()->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('published_by')->references('id')->on('users')->onDelete('set null');

            $table->index(['kind', 'is_published']);
            $table->index('api_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_types');

        Schema::table('content_types', function (Blueprint $table) {
            if (Schema::hasColumn('content_types', 'status')) {
                $table->dropColumn('status');
            }
            if (Schema::hasColumn('content_types', 'show_in_content_manager')) {
                $table->dropColumn('show_in_content_manager');
            }
        });
    }
};
