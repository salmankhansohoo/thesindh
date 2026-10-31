<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The unique key on user_roles (user_id, role_id, team_id) never covered global roles,
 * because databases treat NULL team_ids as different. Users ended up holding the same role
 * several times, and removing it once left them with it.
 *
 * Removes the duplicates (keeping the oldest row) and adds a key over team_key, which is
 * team_id with NULL counted as 0.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('user_roles') || Schema::hasColumn('user_roles', 'team_key')) {
            return;
        }

        $duplicates = DB::table('user_roles')
            ->selectRaw('user_id, role_id, COALESCE(team_id, 0) as team_key, MIN(id) as keep_id')
            ->groupByRaw('user_id, role_id, COALESCE(team_id, 0)')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicates as $duplicate) {
            DB::table('user_roles')
                ->where('user_id', $duplicate->user_id)
                ->where('role_id', $duplicate->role_id)
                ->whereRaw('COALESCE(team_id, 0) = ?', [$duplicate->team_key])
                ->where('id', '!=', $duplicate->keep_id)
                ->delete();
        }

        Schema::table('user_roles', function (Blueprint $table) {
            $table->unsignedBigInteger('team_key')->virtualAs('COALESCE(team_id, 0)');
            $table->unique(['user_id', 'role_id', 'team_key'], 'user_roles_user_role_team_key_unique');
        });
    }

    public function down(): void
    {
        Schema::table('user_roles', function (Blueprint $table) {
            $table->dropUnique('user_roles_user_role_team_key_unique');
            $table->dropColumn('team_key');
        });
    }
};
