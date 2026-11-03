<?php

namespace App\Models\Entries;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Someone assigned to an entry as its author, reviewer or (for one language) translator. */
class EntryAssignment extends Model
{
    public const ROLES = ['author', 'reviewer', 'translator'];

    protected $fillable = ['entry_id', 'user_id', 'role', 'locale', 'assigned_by', 'due_at'];

    protected $casts = ['due_at' => 'datetime'];

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
