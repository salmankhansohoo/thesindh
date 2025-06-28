<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class ContentTag extends Pivot
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'content_tags';

    protected $fillable = [
        'tag_id',
        'taggable_type',
        'taggable_id',
        'content_type',
    ];

    /**
     * Get the tag that owns this relationship.
     */
    public function tag()
    {
        return $this->belongsTo(Tag::class);
    }

    /**
     * Get the taggable model (polymorphic).
     */
    public function taggable()
    {
        return $this->morphTo();
    }

    /**
     * Scope to filter by content type.
     */
    public function scopeByContentType($query, $contentType)
    {
        return $query->where('content_type', $contentType);
    }

    /**
     * Scope to filter by taggable type.
     */
    public function scopeByTaggableType($query, $type)
    {
        return $query->where('taggable_type', $type);
    }
} 