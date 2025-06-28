<?php

namespace App\Models;

use App\Traits\Translatable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Builder;
use OwenIt\Auditing\Contracts\Auditable;

class Tag extends Model implements Auditable
{
    use HasFactory, Translatable, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'slug',
        'parent_id',
        'order',
        'created_by',
        'updated_by',
    ];

    /**
     * The translatable attributes.
     */
    protected $translatable = [
        'name',
        'description',
        'meta_title',
        'meta_description',
    ];

    /**
     * The "booted" method of the model.
     *
     * @return void
     */
    protected static function booted()
    {
        // Optional: Add a global scope for ordering if needed, similar to Category
        static::addGlobalScope('ordered', function (Builder $builder) {
            $builder->orderBy('order', 'asc')->orderBy('name', 'asc');
        });
    }

    /**
     * The posts that belong to the tag.
     * This is the relationship used by sync().
     */
    public function posts(): BelongsToMany
    {
        return $this->belongsToMany(
                        Post::class,
                        'post_tags', // Pivot table name
                        'tag_id',
                        'post_id'
                    )
                    ->using(PostTag::class);
    }

    /**
     * Get all content that belongs to this tag (polymorphic).
     */
    public function content()
    {
        return $this->morphToMany(
            DynamicContent::class,
            'taggable',
            'content_tags',
            'tag_id',
            'taggable_id'
        )->using(ContentTag::class);
    }

    /**
     * Get content by specific content type.
     */
    public function contentByType($contentType)
    {
        return $this->morphToMany(
            DynamicContent::class,
            'taggable',
            'content_tags',
            'tag_id',
            'taggable_id'
        )
        ->using(ContentTag::class)
        ->where('content_type', $contentType);
    }

    /**
     * Get all content tags relationships.
     */
    public function contentTags()
    {
        return $this->hasMany(ContentTag::class);
    }

    /**
     * Get the children of the tag.
     */
    public function children(): HasMany
    {
        return $this->hasMany(Tag::class, 'parent_id', 'id');
    }

    /**
     * Get the parent of the tag.
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Tag::class, 'parent_id', 'id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
