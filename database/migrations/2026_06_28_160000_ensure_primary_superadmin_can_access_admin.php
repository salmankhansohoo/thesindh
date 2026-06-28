<?php

use App\Enums\AccountStatus;
use App\Models\CmsRole;
use App\Models\User;
use App\Models\UserRole;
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

        $rolesTable = Schema::hasTable('roles') ? 'roles' : (Schema::hasTable('cms_roles') ? 'cms_roles' : null);

        if (! $rolesTable || ! Schema::hasTable('user_roles')) {
            return;
        }

        $superAdminRoleId = DB::table($rolesTable)->where('slug', 'super-admin')->value('id');

        if ($superAdminRoleId) {
            $superAdminUserIds = DB::table('user_roles')
                ->where('role_id', $superAdminRoleId)
                ->pluck('user_id');

            if ($superAdminUserIds->isNotEmpty()) {
                DB::table('users')
                    ->whereIn('id', $superAdminUserIds)
                    ->update([
                        'account_status' => AccountStatus::Approved->value,
                        'approved_at' => now(),
                    ]);
            }
        }

        // Ensure the primary bootstrap account can always access admin when present.
        $primaryUser = User::query()->find(1);
        if ($primaryUser && $superAdminRoleId) {
            $primaryUser->forceFill([
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => $primaryUser->approved_at ?? now(),
            ])->save();

            UserRole::query()->firstOrCreate([
                'user_id' => $primaryUser->id,
                'role_id' => $superAdminRoleId,
                'team_id' => null,
            ], [
                'assigned_by' => $primaryUser->id,
            ]);
        }
    }

    public function down(): void
    {
        //
    }
};
