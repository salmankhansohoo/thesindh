<?php

namespace App\Models;

use App\Traits\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use OwenIt\Auditing\Contracts\Auditable;

class Tag extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable, Translatable;

    protected $fillable = [
        'name',
        'slug',
        'content_type',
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
     * Get all content that belongs to this tag (polymorphic).
     */
    public function content()
    {
        return $this->morphToMany(
            ContentManager::class,
            'taggable',
            'content_tags',
            'tag_id',
            'taggable_id'
        )->using(ContentTag::class);
    }

    /**
     * Alias for content() to support legacy controllers.
     */
    public function posts()
    {
        return $this->content();
    }

    /**
     * Get content by specific content type.
     */
    public function contentByType($contentType)
    {
        return $this->morphToMany(
            ContentManager::class,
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
