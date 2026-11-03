<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 3.3.1: public comments point at the shared entry too. entry_id keeps the old content_*
 * row id, so the old storage keeps working until the switch-over (3.6).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            $table->foreignId('shared_entry_id')->nullable()->after('entry_id')->constrained('entries')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('shared_entry_id');
        });
    }
};
