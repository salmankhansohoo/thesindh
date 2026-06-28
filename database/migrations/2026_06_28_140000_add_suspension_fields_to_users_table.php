<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'suspended_content_visibility')) {
                $table->string('suspended_content_visibility', 20)->nullable()->after('approved_by');
            }

            if (! Schema::hasColumn('users', 'account_status_changed_at')) {
                $table->timestamp('account_status_changed_at')->nullable()->after('suspended_content_visibility');
            }

            if (! Schema::hasColumn('users', 'account_status_changed_by')) {
                $table->foreignId('account_status_changed_by')->nullable()->after('account_status_changed_at')
                    ->constrained('users')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'account_status_changed_by')) {
                $table->dropConstrainedForeignId('account_status_changed_by');
            }

            if (Schema::hasColumn('users', 'account_status_changed_at')) {
                $table->dropColumn('account_status_changed_at');
            }

            if (Schema::hasColumn('users', 'suspended_content_visibility')) {
                $table->dropColumn('suspended_content_visibility');
            }
        });
    }
};
