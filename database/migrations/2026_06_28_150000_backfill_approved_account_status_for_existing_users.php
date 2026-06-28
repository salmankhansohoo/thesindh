<?php

use App\Enums\AccountStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'account_status')) {
            return;
        }

        DB::table('users')
            ->whereNull('account_status')
            ->orWhere('account_status', '')
            ->update([
                'account_status' => AccountStatus::Approved->value,
            ]);

        // Grandfather every account that existed before public self-registration approval.
        DB::table('users')
            ->where('account_status', AccountStatus::Pending->value)
            ->where('created_at', '<', '2026-06-28 00:00:00')
            ->update([
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
            ]);
    }

    public function down(): void
    {
        // Non-destructive data backfill.
    }
};
