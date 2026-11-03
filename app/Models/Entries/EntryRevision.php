<?php

namespace App\Models\Entries;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A snapshot of an entry at one save: its shared data and every localisation. Restoring writes a
 * new revision instead of changing history.
 */
class EntryRevision extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['entry_id', 'number', 'status_at_save', 'data', 'localizations', 'author_id', 'note', 'is_autosave'];

    protected $casts = [
        'data' => 'array',
        'localizations' => 'array',
        'is_autosave' => 'boolean',
    ];

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
