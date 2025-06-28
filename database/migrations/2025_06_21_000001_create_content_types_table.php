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
            $table->json('fields'); // Field definitions
            $table->boolean('is_translatable')->default(false);
            $table->boolean('is_published')->default(true);
            $table->boolean('pagebuilder_enabled')->default(false);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');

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
    }
};
