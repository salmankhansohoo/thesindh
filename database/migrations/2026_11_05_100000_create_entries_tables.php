<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 3.1.1 (decision F1): one table of entries for every content type, one localisation row per
 * language (the base language included: each has its own slug, title, fields and status) and a
 * revision per save. Field values are JSON validated against the type's field schema, so adding or
 * changing a field never alters the database schema.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entries', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('content_type_id')->constrained('content_types')->restrictOnDelete();
            // draft, submitted, in_review, changes_requested, approved, scheduled, published, archived
            $table->string('status', 20)->default('draft');
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assignee_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('first_published_at')->nullable();
            $table->timestamp('published_at')->nullable();      // effective or scheduled
            $table->timestamp('last_published_at')->nullable();
            $table->foreignId('locked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('locked_at')->nullable();
            $table->json('data')->nullable();                    // values of fields that are the same in every language
            $table->boolean('is_featured')->default(false);
            $table->boolean('comments_enabled')->nullable();     // null: the type's setting applies
            $table->unsignedInteger('view_count')->default(0);
            $table->unsignedBigInteger('current_revision_id')->nullable();
            // The row this entry came from in its old content_{type} table (migration and 301 map).
            $table->unsignedBigInteger('legacy_id')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['content_type_id', 'status', 'deleted_at', 'published_at']);
            $table->unique(['content_type_id', 'legacy_id']);
        });

        Schema::create('entry_localizations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            // Copied from the entry so slugs can be unique per type and language.
            $table->foreignId('content_type_id')->constrained('content_types')->cascadeOnDelete();
            $table->string('locale', 10);
            $table->string('slug', 255)->nullable();
            $table->string('title', 500)->nullable();
            $table->json('data')->nullable();                    // translated field values
            $table->json('seo')->nullable();
            $table->longText('search_text')->nullable();         // plain text of the title and text fields
            // draft, in_review, approved, published
            $table->string('status', 20)->default('draft');
            $table->foreignId('translated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_machine_translated')->default(false);
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->unique(['entry_id', 'locale']);
            $table->unique(['content_type_id', 'locale', 'slug']);
        });

        Schema::create('entry_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            $table->unsignedInteger('number');
            $table->string('status_at_save', 20);
            // Everything needed to restore: shared data and every localisation at the time of saving.
            $table->json('data')->nullable();
            $table->json('localizations')->nullable();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('note', 500)->nullable();
            $table->boolean('is_autosave')->default(false);
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['entry_id', 'number']);
            $table->index(['entry_id', 'created_at']);
        });

        Schema::table('entries', function (Blueprint $table) {
            $table->foreign('current_revision_id')->references('id')->on('entry_revisions')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('entries', function (Blueprint $table) {
            $table->dropForeign(['current_revision_id']);
        });
        Schema::dropIfExists('entry_revisions');
        Schema::dropIfExists('entry_localizations');
        Schema::dropIfExists('entries');
    }
};
