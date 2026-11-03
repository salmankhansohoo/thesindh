<?php

namespace App\Models;

use App\Models\Concerns\FlushesAccessCache;
use App\Services\Access\PermissionRegistry;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use OwenIt\Auditing\Contracts\Auditable;

class CmsRole extends Model implements Auditable
{
    use HasFactory, FlushesAccessCache;
    use \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'color',
        'level',
        'sort_order',
        'is_default',
        'content_type_permissions',
        'is_system_role',
        'is_active',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'content_type_permissions' => 'array',
        'is_system_role' => 'boolean',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
    ];

    /**
     * Get the users that belong to this role.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles', 'role_id', 'user_id')
            ->withTimestamps()
            ->where(function($query) {
                $query->whereNull('user_roles.expires_at')
                      ->orWhere('user_roles.expires_at', '>', now());
            });
    }

    /**
     * Get the user who created this role.
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who last updated this role.
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Check if role has a specific permission.
     */
    public function hasPermission(string $permission): bool
    {
        return $this->permissions()->where('slug', $permission)->exists();
    }

    /**
     * Check if role has permission for a content type.
     */
    public function hasContentTypePermission(string $contentTypeApiId, string $action): bool
    {
        $contentTypePermissions = $this->content_type_permissions ?? [];

        // Check for wildcard permission
        if (isset($contentTypePermissions['*']) && in_array($action, $contentTypePermissions['*'])) {
            return true;
        }

        // Check for specific content type permission
        if (isset($contentTypePermissions[$contentTypeApiId]) && in_array($action, $contentTypePermissions[$contentTypeApiId])) {
            return true;
        }

        return false;
    }

    /**
     * Where this role sits for "who may manage whom" (User::ROLE_RANKS, lower is more powerful).
     * A custom role ranks as Admin when it can manage users or roles, otherwise as Author.
     */
    public function rank(): int
    {
        if (isset(User::ROLE_RANKS[$this->slug])) {
            return User::ROLE_RANKS[$this->slug];
        }

        $managesPeople = array_intersect(
            PermissionRegistry::normalise($this->permissions->pluck('slug')),
            ['users.manage', 'users.edit_all', 'roles.manage']
        ) !== [];

        return $managesPeople ? User::ROLE_RANKS['admin'] : User::ROLE_RANKS['author'];
    }

    /**
     * The permissions that belong to the CMS role.
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'cms_role_permissions', 'cms_role_id', 'permission_id');
    }

    /**
     * Get the user role assignments for this role.
     */
    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class, 'role_id');
    }

    /**
     * Get all available system permissions.
     */
    public static function getAvailablePermissions(): array
    {
        return Permission::query()
            ->orderBy('group')
            ->orderBy('sort_order')
            ->get()
            ->groupBy('group')
            ->map(function ($group) {
                return $group->map(function ($permission) {
                    return [
                        'slug' => $permission->slug,
                        'name' => $permission->name,
                        'description' => $permission->description,
                    ];
                });
            })
            ->toArray();
    }

    /**
     * Get all available content type actions.
     */
    public static function getAvailableContentTypeActions(): array
    {
        return [
            'view' => 'View entries',
            'create' => 'Create entries',
            'edit' => 'Edit any entry',
            'edit_own' => 'Edit own entries only',
            'delete' => 'Delete entries',
            'publish' => 'Publish/unpublish entries',
        ];
    }

    /**
     * Update content type permissions when a new content type is created.
     */
    public static function updateContentTypePermissions(ContentType $contentType): void
    {
        $roles = static::where('is_active', true)->get();

        foreach ($roles as $role) {
            $permissions = $role->content_type_permissions ?? [];

            // If role has wildcard permissions, no need to add specific ones
            if (isset($permissions['*'])) {
                continue;
            }

            // Add default permissions based on role type
            if ($role->slug === 'super-admin') {
                $permissions[$contentType->api_id] = ['view', 'create', 'edit', 'delete', 'publish'];
            } elseif ($role->name === 'Editor') {
                $permissions[$contentType->api_id] = ['view', 'create', 'edit', 'publish'];
            } elseif ($role->name === 'Author') {
                $permissions[$contentType->api_id] = ['view', 'create', 'edit_own'];
            } elseif ($role->name === 'Contributor') {
                $permissions[$contentType->api_id] = ['view', 'create'];
            }

            $role->update(['content_type_permissions' => $permissions]);
        }
    }

    /**
     * Remove content type permissions when a content type is deleted.
     */
    public static function removeContentTypePermissions(ContentType $contentType): void
    {
        $roles = static::where('is_active', true)->get();

        foreach ($roles as $role) {
            $permissions = $role->content_type_permissions ?? [];

            if (isset($permissions[$contentType->api_id])) {
                unset($permissions[$contentType->api_id]);
                $role->update(['content_type_permissions' => $permissions]);
            }
        }
    }

    /**
     * Scope a query to only include active roles.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
