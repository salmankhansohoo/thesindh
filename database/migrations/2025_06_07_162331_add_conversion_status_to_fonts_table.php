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
        Schema::table('fonts', function (Blueprint $table) {
            $table->enum('conversion_status', ['idle', 'queued', 'processing', 'completed', 'failed'])
                  ->default('idle')
                  ->after('last_converted_at');
            $table->timestamp('conversion_started_at')->nullable()->after('conversion_status');
            $table->timestamp('conversion_completed_at')->nullable()->after('conversion_started_at');
            $table->text('conversion_error')->nullable()->after('conversion_completed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('fonts', function (Blueprint $table) {
            $table->dropColumn([
                'conversion_status',
                'conversion_started_at',
                'conversion_completed_at',
                'conversion_error'
            ]);
        });
    }
};
