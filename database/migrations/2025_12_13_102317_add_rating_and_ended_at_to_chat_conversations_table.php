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
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->integer('rating')->nullable()->after('status'); // 1-5 star rating
            $table->text('review')->nullable()->after('rating'); // Optional review text
            $table->timestamp('ended_at')->nullable()->after('last_message_at'); // When conversation was ended
            $table->foreignId('ended_by')->nullable()->after('ended_at')->constrained('users')->nullOnDelete(); // Who ended it (admin or user)
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->dropForeign(['ended_by']);
            $table->dropColumn(['rating', 'review', 'ended_at', 'ended_by']);
        });
    }
};
