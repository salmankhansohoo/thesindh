<?php

use App\Enums\AccountStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'account_status') || ! Schema::hasTable('user_roles')) {
            return;
        }

        $rolesTable = Schema::hasTable('roles') ? 'roles' : (Schema::hasTable('cms_roles') ? 'cms_roles' : null);

        if (! $rolesTable) {
            return;
        }

        $staffRoleIds = DB::table($rolesTable)
            ->whereIn('slug', ['super-admin', 'admin'])
            ->pluck('id');

        if ($staffRoleIds->isEmpty()) {
            return;
        }

        $staffUserIds = DB::table('user_roles')
            ->whereIn('role_id', $staffRoleIds)
            ->pluck('user_id')
            ->unique()
            ->filter();

        if ($staffUserIds->isEmpty()) {
            return;
        }

        DB::table('users')
            ->whereIn('id', $staffUserIds)
            ->update([
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
            ]);
    }

    public function down(): void
    {
        //
    }
};
