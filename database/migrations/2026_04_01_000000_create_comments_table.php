<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comments', function (Blueprint $table) {
            $table->id();

            // What content this comment belongs to
            $table->foreignId('content_type_id')->constrained('content_types')->cascadeOnDelete();
            $table->unsignedBigInteger('entry_id'); // ID in the dynamic content table

            // Threaded replies
            $table->foreignId('parent_id')->nullable()->constrained('comments')->cascadeOnDelete();

            // Author info (nullable when logged-in user)
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('author_name')->nullable();
            $table->string('author_email')->nullable();
            $table->string('author_website')->nullable();

            // Content
            $table->text('body');

            // Moderation
            $table->enum('status', ['pending', 'approved', 'rejected', 'spam'])->default('pending');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('rejected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('rejected_at')->nullable();
            $table->string('rejection_reason')->nullable();

            // Engagement
            $table->unsignedInteger('likes_count')->default(0);
            $table->boolean('is_pinned')->default(false);

            // Meta
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->tinyInteger('spam_score')->default(0);
            $table->timestamp('edited_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            // Indexes for common queries
            $table->index(['content_type_id', 'entry_id', 'status']);
            $table->index(['status', 'created_at']);
            $table->index(['parent_id', 'status']);
        });

        // Track which users liked which comments
        Schema::create('comment_likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained('comments')->cascadeOnDelete();
            $table->string('identifier'); // IP or user_id
            $table->string('identifier_type')->default('ip'); // 'ip' or 'user'
            $table->timestamps();
            $table->unique(['comment_id', 'identifier', 'identifier_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comment_likes');
        Schema::dropIfExists('comments');
    }
};
