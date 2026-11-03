<?php

namespace App\Models;

use App\Models\Concerns\FlushesAccessCache;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserRole extends Model
{
    use FlushesAccessCache;

    protected $table = 'user_roles';
    protected $fillable = [
        'user_id',
        'role_id', // changed from cms_role_id to match the migration and table
        'team_id',
        'expires_at',
        'created_at',
        'updated_at',
        // add other columns as needed
    ];

    protected $casts = ['expires_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(CmsRole::class, 'role_id'); // changed from cms_role_id to role_id
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    /**
     * Scope a query to only include active user roles.
     */
    public function scopeActive($query)
    {
        // Grouped, so the "or" can't escape the conditions around it.
        return $query->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }
}
