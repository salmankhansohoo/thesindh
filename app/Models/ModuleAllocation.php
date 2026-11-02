<?php

namespace App\Models;

use App\Models\Concerns\FlushesAccessCache;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A module a role or user may use (or, for a user, is denied), optionally limited to one content
 * type. See AccessService for how these combine with permissions.
 */
class ModuleAllocation extends Model
{
    use FlushesAccessCache;

    protected $fillable = ['subject_type', 'subject_id', 'module', 'content_type_id', 'effect', 'expires_at', 'created_by'];

    protected $casts = ['expires_at' => 'datetime'];

    protected static function booted(): void
    {
        static::saving(fn (self $allocation) => $allocation->scope_key = $allocation->content_type_id ?? 0);
    }

    public function contentType(): BelongsTo
    {
        return $this->belongsTo(ContentType::class);
    }
}
