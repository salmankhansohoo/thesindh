<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use OwenIt\Auditing\Contracts\Auditable;

class Team extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'owner_id',
        'is_active',
        'settings',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'settings' => 'array',
    ];

    /**
     * Get the owner of the team.
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * Get the users that belong to this team.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles', 'team_id', 'user_id')
            ->withPivot(['role_id', 'expires_at', 'created_at'])
            ->withTimestamps()
            ->distinct();
    }

    /**
     * Get all user roles for this team.
     */
    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class);
    }

    /**
     * Get all user permissions for this team.
     */
    public function userPermissions(): HasMany
    {
        return $this->hasMany(UserPermission::class);
    }

    /**
     * Scope a query to only include active teams.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Check if a user is a member of this team.
     */
    public function hasMember(User $user): bool
    {
        return $this->users()->where('user_id', $user->id)->exists();
    }

    /**
     * Check if a user is the owner of this team.
     */
    public function isOwnedBy(User $user): bool
    {
        return $this->owner_id === $user->id;
    }

    /**
     * Add a user to the team with a specific role.
     */
    public function addMember(User $user, CmsRole $role, $expiresAt = null): self
    {
        UserRole::create([
            'user_id' => $user->id,
            'role_id' => $role->id,
            'team_id' => $this->id,
            'expires_at' => $expiresAt,
        ]);

        return $this;
    }

    /**
     * Remove a user from the team.
     */
    public function removeMember(User $user): self
    {
        UserRole::where('user_id', $user->id)
            ->where('team_id', $this->id)
            ->delete();

        UserPermission::where('user_id', $user->id)
            ->where('team_id', $this->id)
            ->delete();

        return $this;
    }

    /**
     * Get all members with their roles for this team.
     */
    public function getMembersWithRoles()
    {
        return $this->users()
            ->with(['roles' => function ($query) {
                $query->wherePivot('team_id', $this->id);
            }])
            ->get();
    }
}
