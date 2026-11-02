<?php

namespace App\Models;

use App\Models\Concerns\FlushesAccessCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPermission extends Model
{
    use HasFactory, FlushesAccessCache;

    protected $fillable = [
        'user_id',
        'permission_id',
        'team_id',
        'granted',
        'expires_at',
        'assigned_by',
    ];

    protected $casts = [
        'granted' => 'boolean',
        'expires_at' => 'datetime',
    ];

    /**
     * Get the user that owns the permission assignment.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the permission that is assigned.
     */
    public function permission(): BelongsTo
    {
        return $this->belongsTo(Permission::class);
    }

    /**
     * Get the team this permission assignment belongs to.
     */
    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    /**
     * Get the user who assigned this permission.
     */
    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    /**
     * Scope a query to only include non-expired assignments.
     */
    public function scopeActive($query)
    {
        return $query->where(function ($query) {
            $query->whereNull('expires_at')
                ->orWhere('expires_at', '>', now());
        });
    }

    /**
     * Scope a query to only include expired assignments.
     */
    public function scopeExpired($query)
    {
        return $query->whereNotNull('expires_at')
            ->where('expires_at', '<=', now());
    }

    /**
     * Scope assignments for a specific team.
     */
    public function scopeForTeam($query, $teamId)
    {
        if ($teamId) {
            return $query->where('team_id', $teamId);
        }
        return $query->whereNull('team_id');
    }

    /**
     * Scope a query to only include granted permissions.
     */
    public function scopeGranted($query)
    {
        return $query->where('granted', true);
    }

    /**
     * Scope a query to only include denied permissions.
     */
    public function scopeDenied($query)
    {
        return $query->where('granted', false);
    }

    /**
     * Check if this permission assignment is expired.
     */
    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    /**
     * Check if this permission assignment is active.
     */
    public function isActive(): bool
    {
        return !$this->isExpired();
    }

    /**
     * Check if this permission is granted.
     */
    public function isGranted(): bool
    {
        return $this->granted && $this->isActive();
    }

    /**
     * Check if this permission is denied.
     */
    public function isDenied(): bool
    {
        return !$this->granted && $this->isActive();
    }
}
