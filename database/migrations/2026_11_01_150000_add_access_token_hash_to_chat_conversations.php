<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Visitors prove they own a chat with a random token kept in an httpOnly cookie;
 * only its SHA-256 hash is stored. Knowing someone's email is no longer enough.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('chat_conversations') || Schema::hasColumn('chat_conversations', 'access_token_hash')) {
            return;
        }

        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->string('access_token_hash', 64)->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->dropIndex(['access_token_hash']);
            $table->dropColumn('access_token_hash');
        });
    }
};
