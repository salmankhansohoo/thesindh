<?php

namespace App\Services\Access;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Models\ContentType;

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

    /** @var array<string, array{roles: list<string>, permissions: list<string>, allocations: array<string, array{allowed: list<int>|null, denied: list<int>|null}>}> */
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

    /**
     * allows(), and the module is allocated to the user for this content type (roles plan §5.2).
     * Without a content type it asks whether the user may use the module at all.
     */
    public function allowsIn(User $user, string $permission, ContentType|int|null $contentType = null): bool
    {
        if (! $this->allows($user, $permission)) {
            return false;
        }

        $typeIds = $this->contentTypeIds($user, $this->moduleOf($permission));
        $typeId = $contentType instanceof ContentType ? $contentType->getKey() : $contentType;

        return $typeIds === null || ($typeId === null ? $typeIds !== [] : in_array($typeId, $typeIds, true));
    }

    /**
     * Whether this content type is allocated to the user (anything done to a type's entries,
     * categories or settings follows the content allocation).
     */
    public function mayUseContentType(User $user, ContentType|int $contentType): bool
    {
        $typeIds = $this->contentTypeIds($user);
        $typeId = $contentType instanceof ContentType ? (int) $contentType->getKey() : $contentType;

        return $typeIds === null || in_array($typeId, $typeIds, true);
    }

    /**
     * The content types this user may use in a module: null when not limited, otherwise their ids.
     *
     * @return list<int>|null
     */
    public function contentTypeIds(User $user, string $module = 'content'): ?array
    {
        $summary = $this->summary($user);

        if (in_array('super-admin', $summary['roles'], true)) {
            return null;
        }

        $allocation = $summary['allocations'][$module] ?? ['allowed' => null, 'denied' => []];

        if ($allocation['denied'] === null) {
            return []; // the whole module is denied to this user
        }

        if ($allocation['allowed'] === null) {
            return $allocation['denied'] === [] ? null : array_values(array_diff($this->allContentTypeIds(), $allocation['denied']));
        }

        return array_values(array_diff($allocation['allowed'], $allocation['denied']));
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
     * Each permission this user holds, and where it comes from, for the effective-access preview
     * (roles plan §9): role names, "granted to this person" or "denied for this person", with
     * expiry dates. Not cached: it is only read on the user's admin page.
     *
     * @return array{super_admin: bool, permissions: array<string, array{granted: bool, sources: list<string>}>, content_types: array{all: bool, allowed: list<int>}}
     */
    public function explain(User $user): array
    {
        $isSuperAdmin = $this->hasRole($user, 'super-admin');
        $now = now();
        $active = fn ($query, string $table) => $query->whereNull("{$table}.team_id")
            ->where(fn ($q) => $q->whereNull("{$table}.expires_at")->orWhere("{$table}.expires_at", '>', $now));

        $roles = $active(DB::table('user_roles')->join('cms_roles', 'cms_roles.id', '=', 'user_roles.role_id'), 'user_roles')
            ->where('user_roles.user_id', $user->getKey())->where('cms_roles.is_active', true)
            ->get(['cms_roles.id', 'cms_roles.name', 'user_roles.expires_at']);

        $sources = [];
        foreach ($roles as $role) {
            $label = 'Role: '.$role->name.($role->expires_at ? ' (until '.substr((string) $role->expires_at, 0, 10).')' : '');
            $slugs = DB::table('cms_role_permissions')->join('permissions', 'permissions.id', '=', 'cms_role_permissions.permission_id')
                ->where('cms_role_id', $role->id)->where('permissions.is_active', true)->pluck('permissions.slug');
            foreach (PermissionRegistry::normalise($slugs) as $permission) {
                $sources[$permission][] = $label;
            }
        }

        $overrides = $active(DB::table('user_permissions')->join('permissions', 'permissions.id', '=', 'user_permissions.permission_id'), 'user_permissions')
            ->where('user_permissions.user_id', $user->getKey())->where('permissions.is_active', true)
            ->get(['permissions.slug', 'user_permissions.granted', 'user_permissions.expires_at']);
        foreach ($overrides as $override) {
            $until = $override->expires_at ? ' (until '.substr((string) $override->expires_at, 0, 10).')' : '';
            foreach (PermissionRegistry::normalise([$override->slug]) as $permission) {
                $sources[$permission][] = ($override->granted ? 'Granted to this person' : 'Denied for this person').$until;
            }
        }

        $held = $this->permissions($user);
        $result = [];
        foreach (PermissionRegistry::all() as $permission) {
            $result[$permission] = [
                'granted' => in_array($permission, $held, true),
                'sources' => $isSuperAdmin ? ['Role: Super Admin (everything)'] : ($sources[$permission] ?? []),
            ];
        }

        $typeIds = $this->contentTypeIds($user);

        return [
            'super_admin' => $isSuperAdmin,
            'permissions' => $result,
            'content_types' => ['all' => $typeIds === null, 'allowed' => $typeIds ?? []],
        ];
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
            'allocations' => $this->allocations($user, $roles->keys()->all(), $now),
        ];
    }

    /**
     * Per module: the content type ids allowed (null = not limited) and denied (null = whole module).
     * A role with no rows for a module is not limited in it; one row without a type allows all types.
     *
     * @param  list<int>  $roleIds
     * @return array<string, array{allowed: list<int>|null, denied: list<int>|null}>
     */
    private function allocations(User $user, array $roleIds, $now): array
    {
        if (! Schema::hasTable('module_allocations')) {
            return [];
        }

        $rows = DB::table('module_allocations')
            ->where(fn ($q) => $q->where(fn ($r) => $r->where('subject_type', 'role')->whereIn('subject_id', $roleIds))
                ->orWhere(fn ($u) => $u->where('subject_type', 'user')->where('subject_id', $user->getKey())))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $now))
            ->get(['subject_type', 'subject_id', 'module', 'content_type_id', 'effect']);

        $result = [];
        foreach ($rows->groupBy('module') as $module => $moduleRows) {
            $allows = $moduleRows->where('effect', 'allow');
            $denies = $moduleRows->where('effect', 'deny');

            // Limited only when every role the user holds is limited in this module.
            $unlimitedRole = collect($roleIds)->contains(fn ($roleId) => ! $allows->where('subject_type', 'role')->where('subject_id', $roleId)->count()
                || $allows->where('subject_type', 'role')->where('subject_id', $roleId)->whereNull('content_type_id')->count());
            $userAll = $allows->where('subject_type', 'user')->whereNull('content_type_id')->count() > 0;

            $result[$module] = [
                'allowed' => ($unlimitedRole || $userAll) ? null : $allows->pluck('content_type_id')->filter()->map(fn ($id) => (int) $id)->unique()->values()->all(),
                'denied' => $denies->whereNull('content_type_id')->count() ? null : $denies->pluck('content_type_id')->map(fn ($id) => (int) $id)->unique()->values()->all(),
            ];
        }

        return $result;
    }

    /**
     * @return list<int>
     */
    private function allContentTypeIds(): array
    {
        return DB::table('content_types')->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    private function moduleOf(string $permission): string
    {
        $main = PermissionRegistry::satisfiedBy($permission)[0] ?? $permission;

        return str_contains($main, '.') ? strstr($main, '.', true) : $main;
    }
}
