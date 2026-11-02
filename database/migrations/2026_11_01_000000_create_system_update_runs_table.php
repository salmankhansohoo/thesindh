<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * History of database updates (migrations and seeders) run from Admin › Database updates
 * or `php artisan app:update`, so admins can see what ran, when, by whom and with what result.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system_update_runs', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20);                 // migrate | seed
            $table->string('target')->nullable();       // seeder key for seed runs
            $table->string('status', 20);               // success | failed
            $table->string('source', 20)->default('web'); // web | cli
            $table->json('migrations')->nullable();     // migration names applied by this run
            $table->longText('output')->nullable();
            $table->unsignedInteger('duration_ms')->default(0);
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['type', 'target']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_update_runs');
    }
};
