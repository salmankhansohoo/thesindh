<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 3.1.2: categories and tags as terms with real foreign keys (M-08). A term belongs to one
 * content type, or to every type when content_type_id is empty, so two sections can each have
 * their own "mughal-era".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('terms', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 20);                          // category | tag
            $table->foreignId('content_type_id')->nullable()->constrained('content_types')->cascadeOnDelete();
            $table->unsignedBigInteger('scope_key')->default(0); // content_type_id or 0, for the unique key
            $table->foreignId('parent_id')->nullable()->constrained('terms')->nullOnDelete();
            $table->string('slug', 255);
            $table->string('name', 255);                          // base language
            $table->text('description')->nullable();
            $table->json('translations')->nullable();            // {locale: {name, description, slug}}
            $table->string('icon', 100)->nullable();
            $table->string('color', 30)->nullable();
            $table->json('meta')->nullable();
            $table->unsignedInteger('order')->default(0);
            $table->boolean('is_active')->default(true);
            // The categories or tags row this term came from.
            $table->unsignedBigInteger('legacy_id')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['kind', 'scope_key', 'slug']);
            $table->unique(['kind', 'legacy_id']);
        });

        Schema::create('entry_terms', function (Blueprint $table) {
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            $table->foreignId('term_id')->constrained('terms')->cascadeOnDelete();
            $table->unsignedInteger('order')->default(0);

            $table->primary(['entry_id', 'term_id']);
            $table->index('term_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entry_terms');
        Schema::dropIfExists('terms');
    }
};
