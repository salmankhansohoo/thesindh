<?php

namespace App\Models;

use App\Services\Access\AccessService;
use App\Services\Access\DefaultRoles;
use App\Services\Access\PermissionRegistry;
// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Services\UserAccountStatusService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Collection;
use OwenIt\Auditing\Contracts\Auditable;

class User extends Authenticatable implements Auditable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, \OwenIt\Auditing\Auditable;

    /** @deprecated Use AccountStatus::Pending */
    public const ACCOUNT_STATUS_PENDING = AccountStatus::Pending->value;

    /** @deprecated Use AccountStatus::Approved */
    public const ACCOUNT_STATUS_APPROVED = AccountStatus::Approved->value;

    /** @deprecated Use AccountStatus::Rejected */
    public const ACCOUNT_STATUS_REJECTED = AccountStatus::Rejected->value;

    /** @deprecated Use AccountStatus::Suspended */
    public const ACCOUNT_STATUS_SUSPENDED = AccountStatus::Suspended->value;

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            if ($user->account_status === null || $user->account_status === '') {
                $user->account_status = AccountStatus::Approved->value;
            }
        });
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'first_name',
        'last_name',
        'email',
        'password',
        'account_status',
        'approved_at',
        'approved_by',
        'suspended_content_visibility',
        'account_status_changed_at',
        'account_status_changed_by',
        'created_by',
        'assigned_by',
        'updated_by',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ];

    /**
     * Never written to the audit log.
     *
     * @var list<string>
     */
    protected $auditExclude = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'approved_at' => 'datetime',
            'account_status_changed_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Get the roles assigned to the user.
     */
    public function roles(): BelongsToMany
    {
        // Use UserRole model to get roles assigned via assignRole() method
        return $this->belongsToMany(CmsRole::class, 'user_roles', 'user_id', 'role_id')
            ->withPivot(['team_id', 'expires_at', 'assigned_by', 'created_at'])
            ->withTimestamps()
            ->wherePivot('team_id', null) // Only global roles, not team-specific
            ->where(function($query) {
                $query->whereNull('user_roles.expires_at')
                      ->orWhere('user_roles.expires_at', '>', now());
            });
    }

    /**
     * Get the permissions directly assigned to the user.
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'user_permissions')
            ->withPivot(['team_id', 'granted', 'expires_at', 'created_at'])
            ->withTimestamps();
    }

    /**
     * Get the teams the user belongs to.
     */
    public function teams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class, 'user_roles', 'user_id', 'team_id')
            ->withPivot(['role_id', 'expires_at', 'created_at'])
            ->withTimestamps()
            ->distinct();
    }

    /**
     * Get the teams owned by the user.
     */
    public function ownedTeams(): HasMany
    {
        return $this->hasMany(Team::class, 'owner_id');
    }

    /**
     * Get user role assignments.
     */
    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class);
    }

    /**
     * Get user permission assignments.
     */
    public function userPermissions(): HasMany
    {
        return $this->hasMany(UserPermission::class);
    }

    /**
     * Get the user who created this user.
     */
    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who assigned roles/permissions to this user.
     */
    public function assignedBy()
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    /**
     * Get the user who last updated this user.
     */
    public function updatedBy()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function accountStatusChangedBy()
    {
        return $this->belongsTo(User::class, 'account_status_changed_by');
    }

    public function accountStatus(): AccountStatus
    {
        return AccountStatus::tryFromValue($this->account_status);
    }

    public function suspendedContentVisibility(): SuspendedContentVisibility
    {
        return SuspendedContentVisibility::tryFromValue($this->suspended_content_visibility);
    }

    public function isAccountPending(): bool
    {
        return $this->accountStatus() === AccountStatus::Pending;
    }

    public function isAccountApproved(): bool
    {
        return $this->accountStatus() === AccountStatus::Approved;
    }

    public function isAccountRejected(): bool
    {
        return $this->accountStatus() === AccountStatus::Rejected;
    }

    public function isAccountSuspended(): bool
    {
        return $this->accountStatus() === AccountStatus::Suspended;
    }

    public function canAccessAdmin(): bool
    {
        return $this->accountStatus()->canAccessAdmin() && $this->hasPermission('access-admin');
    }

    public function approveAccount(?int $approvedBy = null): self
    {
        app(UserAccountStatusService::class)->approve($this, $approvedBy);

        return $this->refresh();
    }

    public function rejectAccount(?SuspendedContentVisibility $contentVisibility = null): self
    {
        app(UserAccountStatusService::class)->reject($this, $contentVisibility);

        return $this->refresh();
    }

    public function suspendAccount(?SuspendedContentVisibility $contentVisibility = null): self
    {
        app(UserAccountStatusService::class)->suspend($this, $contentVisibility);

        return $this->refresh();
    }

    public function unsuspendAccount(?int $approvedBy = null): self
    {
        app(UserAccountStatusService::class)->unsuspend($this, $approvedBy);

        return $this->refresh();
    }

    /**
     * Get users created by this user.
     */
    public function createdUsers()
    {
        return $this->hasMany(User::class, 'created_by');
    }

    /**
     * Get users assigned roles/permissions by this user.
     */
    public function assignedUsers()
    {
        return $this->hasMany(User::class, 'assigned_by');
    }

    /**
     * Get users updated by this user.
     */
    public function updatedUsers()
    {
        return $this->hasMany(User::class, 'updated_by');
    }

    /**
     * Rank of the built-in roles: lower is more powerful.
     */
    public const ROLE_RANKS = DefaultRoles::RANKS;

    /**
     * The one test for Super Admin: holding the active super-admin role.
     */
    public function isSuperAdmin(): bool
    {
        return $this->hasRole('super-admin');
    }

    /**
     * This user's rank: the most powerful of their active global roles (see ROLE_RANKS).
     * A custom role ranks as Admin when it can manage users or roles, otherwise as Author.
     * Users without a role rank last.
     */
    public function rank(): int
    {
        $ranks = $this->roles()->where('cms_roles.is_active', true)->with('permissions')->get()
            ->map(function (CmsRole $role) {
                if (isset(self::ROLE_RANKS[$role->slug])) {
                    return self::ROLE_RANKS[$role->slug];
                }

                $managesPeople = $role->permissions->pluck('slug')
                    ->intersect(['manage-users', 'edit-users', 'manage-roles', 'edit-roles'])
                    ->isNotEmpty();

                return $managesPeople ? self::ROLE_RANKS['admin'] : self::ROLE_RANKS['author'];
            });

        return $ranks->min() ?? 99;
    }

    /**
     * Whether this user is the only approved Super Admin left (who must never be removed or locked out).
     */
    public function isLastSuperAdmin(): bool
    {
        if (! $this->isSuperAdmin()) {
            return false;
        }

        return ! static::query()
            ->whereKeyNot($this->id)
            ->where('account_status', AccountStatus::Approved->value)
            ->whereHas('userRoles', fn ($query) => $query->whereNull('team_id')->active()
                ->whereHas('role', fn ($role) => $role->where('slug', 'super-admin')->where('is_active', true)))
            ->exists();
    }

    /**
     * Check if the user has a specific role.
     */
    public function hasRole(string|CmsRole $role, ?Team $team = null): bool
    {
        if (is_string($role)) {
            $roleSlug = $role;
        } else {
            $roleSlug = $role->slug;
        }

        // Global roles come from the cached access summary; team roles are looked up directly.
        if (! $team) {
            return app(AccessService::class)->hasRole($this, $roleSlug);
        }

        $query = $this->userRoles()
            ->whereHas('role', function ($query) use ($roleSlug) {
                $query->where('slug', $roleSlug)->where('is_active', true);
            })
            ->active();

        if ($team) {
            $query->where('team_id', $team->id);
        } else {
            $query->whereNull('team_id');
        }

        return $query->exists();
    }

    /**
     * Check if the user has any of the given roles.
     */
    public function hasAnyRole(array $roles, ?Team $team = null): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role, $team)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if the user has all of the given roles.
     */
    public function hasAllRoles(array $roles, ?Team $team = null): bool
    {
        foreach ($roles as $role) {
            if (!$this->hasRole($role, $team)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Check if the user has a specific permission.
     */
    public function hasPermission(string|Permission $permission, ?Team $team = null): bool
    {
        if (is_string($permission)) {
            $permissionSlug = $permission;
        } else {
            $permissionSlug = $permission->slug;
        }

        // Global checks (old slugs or new module.action permissions) go through AccessService;
        // team-scoped checks keep the direct lookup below.
        if (! $team) {
            return app(AccessService::class)->allows($this, $permissionSlug);
        }

        // Team-scoped: the same permission names as AccessService, read from this team's assignments.
        if ($this->hasRole('super-admin', $team)) {
            return true;
        }

        $needed = PermissionRegistry::satisfiedBy($permissionSlug);
        $covers = fn ($slugs) => collect($slugs)->flatMap(fn (string $slug) => PermissionRegistry::grants($slug))->intersect($needed)->isNotEmpty();

        $overrides = $this->userPermissions()->active()->where('team_id', $team->id)
            ->with('permission:id,slug,is_active')->get()
            ->filter(fn ($override) => $override->permission?->is_active);

        $denied = $overrides->where('granted', false)->pluck('permission.slug')
            ->flatMap(fn (string $slug) => [...PermissionRegistry::grants($slug), ...PermissionRegistry::satisfiedBy($slug)]);
        if ($denied->intersect($needed)->isNotEmpty()) {
            return false;
        }

        if ($covers($overrides->where('granted', true)->pluck('permission.slug'))) {
            return true;
        }

        $roleSlugs = $this->userRoles()->active()->where('team_id', $team->id)
            ->with(['role' => fn ($role) => $role->where('is_active', true)->with(['permissions' => fn ($q) => $q->where('is_active', true)])])
            ->get()
            ->flatMap(fn ($assignment) => $assignment->role?->permissions->pluck('slug') ?? []);

        return $covers($roleSlugs);
    }

    /**
     * Check if the user has any of the given permissions.
     */
    public function hasAnyPermission(array $permissions, ?Team $team = null): bool
    {
        foreach ($permissions as $permission) {
            if ($this->hasPermission($permission, $team)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if the user has all of the given permissions.
     */
    public function hasAllPermissions(array $permissions, ?Team $team = null): bool
    {
        foreach ($permissions as $permission) {
            if (!$this->hasPermission($permission, $team)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Assign a role to the user.
     */
    public function assignRole(string|CmsRole $role, ?Team $team = null, $expiresAt = null): self
    {
        if (is_string($role)) {
            $role = CmsRole::where('slug', $role)->firstOrFail();
        }

        UserRole::updateOrCreate(
            [
                'user_id' => $this->id,
                'role_id' => $role->id,
                'team_id' => $team?->id,
            ],
            [
                'expires_at' => $expiresAt,
                'assigned_by' => \Illuminate\Support\Facades\Auth::id(),
            ]
        );

        return $this;
    }

    /**
     * Remove a role from the user.
     */
    public function removeRole(string|CmsRole $role, ?Team $team = null): self
    {
        if (is_string($role)) {
            $role = CmsRole::where('slug', $role)->first();
        }

        $query = UserRole::where('user_id', $this->id)
            ->where('role_id', $role->id);

        if ($team) {
            $query->where('team_id', $team->id);
        } else {
            $query->whereNull('team_id');
        }

        $query->delete();
        app(AccessService::class)->flush(); // query deletes skip model events

        return $this;
    }

    /**
     * Give permission to the user.
     */
    public function givePermissionTo(string|Permission $permission, ?Team $team = null, $expiresAt = null): self
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->firstOrFail();
        }

        UserPermission::updateOrCreate(
            [
                'user_id' => $this->id,
                'permission_id' => $permission->id,
                'team_id' => $team?->id,
            ],
            [
                'granted' => true,
                'expires_at' => $expiresAt,
                'assigned_by' => \Illuminate\Support\Facades\Auth::id(),
            ]
        );

        return $this;
    }

    /**
     * Revoke permission from the user.
     */
    public function revokePermissionTo(string|Permission $permission, ?Team $team = null): self
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
            if (!$permission) {
                return $this;
            }
        }

        $query = UserPermission::where('user_id', $this->id)
            ->where('permission_id', $permission->id);

        if ($team) {
            $query->where('team_id', $team->id);
        } else {
            $query->whereNull('team_id');
        }

        $query->delete();
        app(AccessService::class)->flush(); // query deletes skip model events

        return $this;
    }

    /**
     * Deny permission to the user (explicit denial).
     */
    public function denyPermissionTo(string|Permission $permission, ?Team $team = null, $expiresAt = null): self
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->firstOrFail();
        }

        UserPermission::updateOrCreate(
            [
                'user_id' => $this->id,
                'permission_id' => $permission->id,
                'team_id' => $team?->id,
            ],
            [
                'granted' => false,
                'expires_at' => $expiresAt,
            ]
        );

        return $this;
    }

    /**
     * Get all permissions for the user (from CMS roles and direct assignments).
     */
    public function getAllPermissions(?Team $team = null): Collection
    {
        // Permissions via CMS roles (through user_roles table)
        $rolePermissions = Permission::whereHas('roles', function ($query) use ($team) {
            $query->whereHas('userRoles', function ($userRoleQuery) use ($team) {
                $userRoleQuery->where('user_id', $this->id)
                    ->where('is_active', true);
                if ($team) {
                    $userRoleQuery->where('team_id', $team->id);
                } else {
                    $userRoleQuery->whereNull('team_id');
                }
                // Check expiration
                $userRoleQuery->where(function($q) {
                    $q->whereNull('expires_at')
                      ->orWhere('expires_at', '>', now());
                });
            });
        })->get();

        // Permissions directly assigned to the user (user_permissions, with team_id)
        $directPermissions = Permission::whereHas('users', function ($query) use ($team) {
            $query->where('user_id', $this->id)
                ->where('user_permissions.granted', true);
            if ($team) {
                $query->where('user_permissions.team_id', $team->id);
            } else {
                $query->whereNull('user_permissions.team_id');
            }
        })->get();

        return $rolePermissions->merge($directPermissions)->unique('id');
    }

    /**
     * Get the user's roles for a specific team.
     */
    public function getRolesForTeam(?Team $team = null): Collection
    {
        $query = $this->userRoles()->with('role')->active();

        if ($team) {
            $query->where('team_id', $team->id);
        } else {
            $query->whereNull('team_id');
        }

        return $query->get()->pluck('role');
    }

    /**
     * Check if user is member of a team.
     */
    public function isMemberOf(Team $team): bool
    {
        return $this->userRoles()
            ->where('team_id', $team->id)
            ->active()
            ->exists();
    }

    /**
     * Check if user owns a team.
     */
    public function ownsTeam(Team $team): bool
    {
        return $team->owner_id === $this->id;
    }

    /**
     * Sync roles for the user (optionally scoped to a team).
     */
    public function syncRoles(array $roles, ?Team $team = null): self
    {
        // Remove existing roles for the team/global scope
        $query = UserRole::where('user_id', $this->id);
        if ($team) {
            $query->where('team_id', $team->id);
        } else {
            $query->whereNull('team_id');
        }
        $query->delete();
        app(AccessService::class)->flush(); // query deletes skip model events

        // Add new roles
        foreach ($roles as $role) {
            $this->assignRole($role, $team);
        }

        return $this;
    }

    /**
     * Get the CMS roles that belong to this user.
     */
    public function cmsRoles(): BelongsToMany
    {
        return $this->roles();
    }

    /**
     * Check if user has a specific CMS permission.
     */
    public function hasCmsPermission(string $permission): bool
    {
        return $this->cmsRoles()->where('is_active', true)->get()
            ->some(fn($role) => $role->hasPermission($permission));
    }

    /**
     * Check if user has permission for a content type action.
     */
    public function hasContentTypePermission(string $contentTypeApiId, string $action): bool
    {
        return $this->cmsRoles()->where('is_active', true)->get()
            ->some(fn($role) => $role->hasContentTypePermission($contentTypeApiId, $action));
    }

    /**
     * Get all CMS permissions for this user.
     */
    public function getAllCmsPermissions(): array
    {
        $permissions = [];

        foreach ($this->cmsRoles()->where('is_active', true)->get() as $role) {
            $permissions = array_merge($permissions, $role->permissions ?? []);
        }

        return array_unique($permissions);
    }

    /**
     * Get all content type permissions for this user.
     */
    public function getAllContentTypePermissions(): array
    {
        $permissions = [];

        foreach ($this->cmsRoles()->where('is_active', true)->get() as $role) {
            foreach ($role->content_type_permissions ?? [] as $contentType => $actions) {
                if (!isset($permissions[$contentType])) {
                    $permissions[$contentType] = [];
                }
                $permissions[$contentType] = array_unique(array_merge($permissions[$contentType], $actions));
            }
        }

        return $permissions;
    }
}
