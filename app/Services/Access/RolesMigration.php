<?php

namespace App\Services\Access;

use App\Models\CmsRole;
use Illuminate\Support\Facades\DB;

/**
 * Moves existing roles and people onto the new permissions (milestone 2.4, roles plan §4.4 and §6):
 *
 * 1. Each role gets the new permissions its old ones map to (its old rows stay, for rollback),
 *    and user-level grants and denials are copied the same way.
 * 2. The Managing Editor and Viewer roles added in 2.1 are merged into "editor" and "subscriber",
 *    which keep their slugs and take those names.
 * 3. People holding several global roles keep only the highest-ranked one (decision A7).
 *
 * plan() describes the changes without making them (php artisan access:migrate --dry-run).
 */
class RolesMigration
{
    /** Roles from 2.1 that become existing ones. */
    public const MERGES = ['managing-editor' => 'editor', 'viewer' => 'subscriber'];

    public const NAMES = ['editor' => 'Managing Editor', 'subscriber' => 'Viewer'];

    /**
     * @return array{
     *     roles: array<string, list<string>>,
     *     overrides: list<array{user_id: int, from: string, to: list<string>}>,
     *     merges: array<string, array{into: string, users: list<int>}>,
     *     renames: array<string, string>,
     *     single_role: list<array{user_id: int, email: string, keep: string, remove: list<string>}>
     * }
     */
    public function plan(): array
    {
        return [
            'roles' => $this->rolePermissionsToAdd(),
            'overrides' => $this->overridesToCopy(),
            'merges' => $this->roleMerges(),
            'renames' => collect(self::NAMES)->filter(fn ($name, $slug) => CmsRole::where('slug', $slug)->where('name', '!=', $name)->exists())->all(),
            'single_role' => $this->extraRoles(),
        ];
    }

    public function apply(): array
    {
        $plan = $this->plan();
        $permissionIds = DB::table('permissions')->pluck('id', 'slug');

        DB::transaction(function () use ($plan, $permissionIds) {
            foreach ($plan['roles'] as $slug => $permissions) {
                $roleId = DB::table('cms_roles')->where('slug', $slug)->value('id');
                foreach ($permissions as $permission) {
                    if (isset($permissionIds[$permission])) {
                        DB::table('cms_role_permissions')->insertOrIgnore(['cms_role_id' => $roleId, 'permission_id' => $permissionIds[$permission], 'created_at' => now(), 'updated_at' => now()]);
                    }
                }
            }

            foreach ($plan['overrides'] as $copy) {
                $source = DB::table('user_permissions')->where('id', $copy['override_id'])->first();
                foreach ($copy['to'] as $permission) {
                    if (isset($permissionIds[$permission])) {
                        DB::table('user_permissions')->insertOrIgnore([
                            'user_id' => $source->user_id, 'permission_id' => $permissionIds[$permission], 'team_id' => $source->team_id,
                            'granted' => $source->granted, 'expires_at' => $source->expires_at, 'created_at' => now(), 'updated_at' => now(),
                        ]);
                    }
                }
            }

            foreach ($plan['merges'] as $from => $merge) {
                $fromId = DB::table('cms_roles')->where('slug', $from)->value('id');
                $intoId = DB::table('cms_roles')->where('slug', $merge['into'])->value('id');
                foreach ($merge['users'] as $userId) {
                    DB::table('user_roles')->insertOrIgnore(['user_id' => $userId, 'role_id' => $intoId, 'team_id' => null, 'created_at' => now(), 'updated_at' => now()]);
                }
                DB::table('user_roles')->where('role_id', $fromId)->delete();
                DB::table('module_allocations')->where('subject_type', 'role')->where('subject_id', $fromId)->update(['subject_id' => $intoId]);
                DB::table('cms_role_permissions')->where('cms_role_id', $fromId)->delete();
                DB::table('cms_roles')->where('id', $fromId)->delete();
            }

            foreach (self::NAMES as $slug => $name) {
                DB::table('cms_roles')->where('slug', $slug)->update(['name' => $name, 'updated_at' => now()]);
            }

            foreach ($plan['single_role'] as $person) {
                DB::table('user_roles')
                    ->where('user_id', $person['user_id'])
                    ->whereNull('team_id')
                    ->whereIn('role_id', DB::table('cms_roles')->whereIn('slug', $person['remove'])->select('id'))
                    ->delete();
            }
        });

        app(AccessService::class)->flush();

        return $plan;
    }

    /**
     * @return array<string, list<string>>
     */
    private function rolePermissionsToAdd(): array
    {
        $result = [];
        foreach (DB::table('cms_roles')->get(['id', 'slug']) as $role) {
            $held = DB::table('cms_role_permissions')->join('permissions', 'permissions.id', '=', 'cms_role_permissions.permission_id')
                ->where('cms_role_id', $role->id)->pluck('permissions.slug');
            $mapped = $held->filter(fn ($slug) => PermissionRegistry::isLegacy($slug))
                ->flatMap(fn ($slug) => PermissionRegistry::grants($slug))->unique()->diff($held)->values()->all();

            if ($mapped !== []) {
                $result[$role->slug] = $mapped;
            }
        }

        return $result;
    }

    /**
     * @return list<array{override_id: int, user_id: int, from: string, to: list<string>}>
     */
    private function overridesToCopy(): array
    {
        return DB::table('user_permissions')->join('permissions', 'permissions.id', '=', 'user_permissions.permission_id')
            ->get(['user_permissions.id', 'user_permissions.user_id', 'permissions.slug'])
            ->filter(fn ($row) => PermissionRegistry::isLegacy($row->slug) && PermissionRegistry::grants($row->slug) !== [])
            ->map(fn ($row) => ['override_id' => (int) $row->id, 'user_id' => (int) $row->user_id, 'from' => $row->slug, 'to' => PermissionRegistry::grants($row->slug)])
            ->values()->all();
    }

    /**
     * @return array<string, array{into: string, users: list<int>}>
     */
    private function roleMerges(): array
    {
        $result = [];
        foreach (self::MERGES as $from => $into) {
            $fromId = DB::table('cms_roles')->where('slug', $from)->value('id');
            if ($fromId && DB::table('cms_roles')->where('slug', $into)->exists()) {
                $result[$from] = ['into' => $into, 'users' => DB::table('user_roles')->where('role_id', $fromId)->whereNull('team_id')->pluck('user_id')->map(fn ($id) => (int) $id)->unique()->values()->all()];
            }
        }

        return $result;
    }

    /**
     * People with more than one global role, after merges: who keeps what.
     *
     * @return list<array{user_id: int, email: string, keep: string, remove: list<string>}>
     */
    private function extraRoles(): array
    {
        $rows = DB::table('user_roles')->join('cms_roles', 'cms_roles.id', '=', 'user_roles.role_id')->join('users', 'users.id', '=', 'user_roles.user_id')
            ->whereNull('user_roles.team_id')
            ->get(['users.id as user_id', 'users.email', 'cms_roles.slug', 'cms_roles.level']);

        $result = [];
        foreach ($rows->groupBy('user_id') as $userId => $roles) {
            $slugs = $roles->map(fn ($role) => self::MERGES[$role->slug] ?? $role->slug)->unique();
            if ($slugs->count() < 2) {
                continue;
            }

            $levels = $roles->mapWithKeys(fn ($role) => [self::MERGES[$role->slug] ?? $role->slug => DefaultRoles::RANKS[self::MERGES[$role->slug] ?? $role->slug] ?? (int) ($role->level ?: 99)]);
            $keep = $levels->sort()->keys()->first();

            $result[] = ['user_id' => (int) $userId, 'email' => (string) $roles->first()->email, 'keep' => $keep, 'remove' => $slugs->reject(fn ($slug) => $slug === $keep)->values()->all()];
        }

        return $result;
    }
}
