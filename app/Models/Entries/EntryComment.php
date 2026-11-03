<?php

namespace App\Models\Entries;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A note between editors on an entry (not a public comment), optionally on one revision and text span. */
class EntryComment extends Model
{
    protected $fillable = ['entry_id', 'revision_id', 'author_id', 'body', 'anchor', 'resolved_at', 'resolved_by'];

    protected $casts = ['anchor' => 'array', 'resolved_at' => 'datetime'];

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
