<?php

namespace App\Models;

use App\Models\Concerns\FlushesAccessCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use OwenIt\Auditing\Contracts\Auditable;

class Permission extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable, FlushesAccessCache;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'group',
        'is_active',
        'sort_order',
        'module',
        'action',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Get the roles that have this permission.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(CmsRole::class, 'cms_role_permissions', 'permission_id', 'cms_role_id');
    }

    /**
     * Get the users that have this permission directly assigned.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_permissions')
            ->withPivot(['team_id', 'granted', 'expires_at', 'created_at'])
            ->withTimestamps();
    }

    /**
     * Scope a query to only include active permissions.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope a query to filter by group.
     */
    public function scopeInGroup($query, string $group)
    {
        return $query->where('group', $group);
    }

    /**
     * Get permissions grouped by their group.
     */
    public static function getGrouped(): array
    {
        return static::active()
            ->orderBy('group')
            ->orderBy('sort_order')
            ->get()
            ->groupBy('group')
            ->toArray();
    }

    /**
     * Get all available permission groups.
     */
    public static function getGroups(): array
    {
        return static::active()
            ->distinct()
            ->pluck('group')
            ->filter()
            ->sort()
            ->values()
            ->toArray();
    }

    public static function denialMessageForSlug(string $slug): string
    {
        $permission = static::query()
            ->where('slug', $slug)
            ->first();

        if ($permission?->name) {
            return "You don't have permission to {$permission->name}.";
        }

        return 'You do not have permission to perform this action.';
    }

    /**
     * @param  list<string>  $slugs
     */
    public static function denialMessageForSlugs(array $slugs): string
    {
        $permissions = static::query()
            ->whereIn('slug', $slugs)
            ->orderBy('name')
            ->get(['name', 'slug']);

        if ($permissions->count() === 1) {
            return static::denialMessageForSlug($permissions->first()->slug);
        }

        if ($permissions->isNotEmpty()) {
            $names = $permissions->pluck('name')->all();

            if (count($names) === 2) {
                return "You need the {$names[0]} or {$names[1]} permission.";
            }

            $last = array_pop($names);
            $list = implode(', ', $names);

            return "You need the {$list}, or {$last} permission.";
        }

        return 'You do not have permission to perform this action.';
    }
}
