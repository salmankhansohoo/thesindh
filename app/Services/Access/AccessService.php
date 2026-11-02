<?php

namespace App\Services\Access;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Answers "may this user do X?" from one cached summary per user: their active roles and the new
 * permissions those roles and their own grants and denials resolve to (roles plan §3, §5.2).
 *
 * The summary is cached under a version number; any change to roles, permissions or assignments
 * calls flush(), which bumps the version, so changes apply on the next request. Within a request
 * it is read once.
 */
class AccessService
{
    private const VERSION_KEY = 'access.version';

    private const TTL_SECONDS = 600;

    /** @var array<string, array{roles: list<string>, permissions: list<string>}> */
    private array $memo = [];

    public function allows(User $user, string $permission): bool
    {
        $summary = $this->summary($user);

        if (in_array('super-admin', $summary['roles'], true)) {
            return true;
        }

        // Entering the admin area needs no permission of its own: any module the user may use is enough.
        if (in_array($permission, ['access-admin', 'view-dashboard'], true)) {
            return $summary['permissions'] !== [];
        }

        return array_intersect(PermissionRegistry::satisfiedBy($permission), $summary['permissions']) !== [];
    }

    public function hasRole(User $user, string $slug): bool
    {
        return in_array($slug, $this->summary($user)['roles'], true);
    }

    /**
     * The new permissions this user holds (every one, for a Super Admin).
     *
     * @return list<string>
     */
    public function permissions(User $user): array
    {
        $summary = $this->summary($user);

        return in_array('super-admin', $summary['roles'], true) ? PermissionRegistry::all() : $summary['permissions'];
    }

    /**
     * @return list<string>
     */
    public function roles(User $user): array
    {
        return $this->summary($user)['roles'];
    }

    /**
     * Call after any change to roles, permissions or who holds them.
     */
    public function flush(): void
    {
        Cache::forever(self::VERSION_KEY, $this->version() + 1);
        $this->memo = [];
    }

    /**
     * @return array{roles: list<string>, permissions: list<string>}
     */
    private function summary(User $user): array
    {
        $key = "access:{$user->getKey()}:{$this->version()}";

        return $this->memo[$key] ??= Cache::remember($key, self::TTL_SECONDS, fn () => $this->build($user));
    }

    private function version(): int
    {
        return (int) Cache::get(self::VERSION_KEY, 1);
    }

    /**
     * Global (not team) assignments only; team-scoped checks keep their own path on User.
     *
     * @return array{roles: list<string>, permissions: list<string>}
     */
    private function build(User $user): array
    {
        $now = now();
        $active = fn ($query, string $table) => $query->whereNull("{$table}.team_id")
            ->where(fn ($q) => $q->whereNull("{$table}.expires_at")->orWhere("{$table}.expires_at", '>', $now));

        $roles = $active(DB::table('user_roles')->join('cms_roles', 'cms_roles.id', '=', 'user_roles.role_id'), 'user_roles')
            ->where('user_roles.user_id', $user->getKey())
            ->where('cms_roles.is_active', true)
            ->pluck('cms_roles.slug', 'cms_roles.id');

        $granted = DB::table('cms_role_permissions')
            ->join('permissions', 'permissions.id', '=', 'cms_role_permissions.permission_id')
            ->whereIn('cms_role_permissions.cms_role_id', $roles->keys())
            ->where('permissions.is_active', true)
            ->pluck('permissions.slug')
            ->all();

        $overrides = $active(DB::table('user_permissions')->join('permissions', 'permissions.id', '=', 'user_permissions.permission_id'), 'user_permissions')
            ->where('user_permissions.user_id', $user->getKey())
            ->where('permissions.is_active', true)
            ->get(['permissions.slug', 'user_permissions.granted']);

        $permissions = collect($granted)
            ->merge($overrides->where('granted', true)->pluck('slug'))
            ->flatMap(fn (string $slug) => PermissionRegistry::grants($slug))
            ->unique();

        // A denial removes everything that would satisfy a check for the denied slug.
        $denied = $overrides->where('granted', false)->pluck('slug')
            ->flatMap(fn (string $slug) => [...PermissionRegistry::grants($slug), ...PermissionRegistry::satisfiedBy($slug)]);

        return [
            'roles' => $roles->values()->unique()->values()->all(),
            'permissions' => $permissions->diff($denied)->values()->all(),
        ];
    }
}
