<?php

namespace App\Models;

use App\Traits\Translatable;
use App\Traits\HasFrontendUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

class Post extends Model implements Auditable
{
    use HasFactory, SoftDeletes, Translatable, HasFrontendUrl, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'title',
        'slug',
        'user_id',
        'status',
        'created_by',
        'updated_by',
        'published_at',
        'published_by',
    ];

    protected $casts = [
        'published_at' => 'datetime',
    ];

    /**
     * The translatable attributes.
     */
    protected $translatable = [
        'title',
        'excerpt',
        'content',
        'meta_title',
        'meta_description',
    ];

    /**
     * The tags that belong to the post.
     * This is the relationship used by sync().
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(
                        Tag::class,
                        'post_tags', // Pivot table name
                        'post_id',
                        'tag_id'
                    )
                    ->using(PostTag::class);
    }

    /**
     * Get the pivot table records for post tags directly.
     * Not typically used by sync(), but can be useful for other queries.
     */
    public function postTags(): HasMany
    {
        return $this->hasMany(PostTag::class);
    }

    /**
     * The categories that belong to the post.
     * This is the relationship used by sync().
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(
                        Category::class,
                        'post_categories', // Pivot table name
                        'post_id',
                        'category_id'
                    )
                    ->using(PostCategory::class);
    }

    /**
     * Get the pivot table records for post categories directly.
     * Not typically used by sync(), but can be useful for other queries.
     */
    public function postCategories(): HasMany
    {
        return $this->hasMany(PostCategory::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    public function pageBuilderData()
    {
        return $this->morphMany(\App\PageBuilder\Models\PageBuilderData::class, 'model');
    }

    public function contentBlocks()
    {
        return $this->pageBuilderData()->where('content_type', 'post')->orderBy('created_at');
    }

    public function navigationItems(): MorphMany
    {
        return $this->morphMany(NavigationItem::class, 'linkable', 'item_type', 'item_id');
    }

    /**
     * Generate the frontend URL for this post
     */
    public function getFrontendUrl(): string
    {
        $urlService = app(\App\Services\UrlStructureService::class);
        return $urlService->generatePostUrl($this);
    }

    /**
     * Get the route key name for this model
     */
    public function getRouteKeyName(): string
    {
        $structureType = \App\Models\GlobalSetting::getSetting('url_structure_type', 'slug');
        return $structureType === 'id' ? 'id' : 'slug';
    }
}
