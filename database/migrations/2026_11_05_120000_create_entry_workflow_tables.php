<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 3.1.3: the editorial workflow (who moved an entry between statuses and why, notes between
 * editors, who is assigned) and where each media file is used (M-14: safe deletion, "used in").
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entry_transitions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            $table->string('locale', 10)->nullable();            // null: the entry as a whole
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20);
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('comment')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['entry_id', 'created_at']);
        });

        Schema::create('entry_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            $table->foreignId('revision_id')->nullable()->constrained('entry_revisions')->nullOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('body');
            $table->json('anchor')->nullable();                  // the field and text span it refers to
            $table->timestamp('resolved_at')->nullable();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['entry_id', 'resolved_at']);
        });

        Schema::create('entry_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('entries')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('role', 20);                          // author | reviewer | translator
            $table->string('locale', 10)->nullable();            // for translators
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('due_at')->nullable();
            $table->timestamps();

            $table->unique(['entry_id', 'user_id', 'role', 'locale']);
        });

        Schema::create('media_usages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('media_id')->constrained('media')->cascadeOnDelete();
            $table->string('usable_type', 100);
            $table->unsignedBigInteger('usable_id');
            $table->string('field_key', 100);
            $table->string('locale', 10)->nullable();
            $table->timestamps();

            $table->unique(['media_id', 'usable_type', 'usable_id', 'field_key', 'locale'], 'media_usages_unique');
            $table->index(['usable_type', 'usable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_usages');
        Schema::dropIfExists('entry_assignments');
        Schema::dropIfExists('entry_comments');
        Schema::dropIfExists('entry_transitions');
    }
};
