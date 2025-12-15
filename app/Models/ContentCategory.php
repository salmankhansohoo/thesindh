<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class ContentCategory extends Pivot
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'content_categories';

    protected $fillable = [
        'category_id',
        'categorizable_type',
        'categorizable_id',
        'content_type',
    ];

    /**
     * Get the category that owns this relationship.
     */
    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Get the categorizable model (polymorphic).
     */
    public function categorizable()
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
     * Scope to filter by categorizable type.
     */
    public function scopeByCategorizableType($query, $type)
    {
        return $query->where('categorizable_type', $type);
    }
} 