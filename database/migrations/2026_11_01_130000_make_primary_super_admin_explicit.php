<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * User #1 used to be a Super Admin by a hidden rule in the code ("id === 1"). That rule is gone,
 * so this gives the account the Super Admin role instead: same access, now visible (and removable)
 * on the Roles screen.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('cms_roles') || ! Schema::hasTable('user_roles') || ! DB::table('users')->where('id', 1)->exists()) {
            return;
        }

        $roleId = DB::table('cms_roles')->where('slug', 'super-admin')->value('id');

        if (! $roleId) {
            return;
        }

        $hasRole = DB::table('user_roles')
            ->where('user_id', 1)
            ->where('role_id', $roleId)
            ->whereNull('team_id')
            ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->exists();

        if (! $hasRole) {
            DB::table('user_roles')->insert([
                'user_id' => 1,
                'role_id' => $roleId,
                'team_id' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Role assignments written directly skip model events, so cached access is refreshed here.
        app(\App\Services\Access\AccessService::class)->flush();
    }

    public function down(): void
    {
        // Keeps the role: removing it could lock the site out of its only Super Admin.
    }
};
