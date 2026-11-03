<?php

namespace App\Models\Entries;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Who moved an entry (or one language of it) from one status to another, and why. */
class EntryTransition extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['entry_id', 'locale', 'from_status', 'to_status', 'actor_id', 'comment'];

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
