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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(CmsRole::class, 'role_id'); // changed from cms_role_id to role_id
    }

    /**
     * Scope a query to only include active user roles.
     */
    public function scopeActive($query)
    {
        return $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
    }
}
