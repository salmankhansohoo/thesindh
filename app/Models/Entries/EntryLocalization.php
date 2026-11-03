<?php

namespace App\Models\Entries;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * An entry in one language: its own slug, title, translated fields, SEO and status, so each
 * language is reviewed and published on its own (SEO-02).
 */
class EntryLocalization extends Model
{
    public const STATUSES = ['draft', 'in_review', 'approved', 'published'];

    protected $fillable = [
        'entry_id', 'content_type_id', 'locale', 'slug', 'title', 'data', 'seo', 'search_text', 'status',
        'translated_by', 'reviewed_by', 'is_machine_translated', 'published_at',
    ];

    protected $casts = [
        'data' => 'array',
        'seo' => 'array',
        'is_machine_translated' => 'boolean',
        'published_at' => 'datetime',
    ];

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function translator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'translated_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
