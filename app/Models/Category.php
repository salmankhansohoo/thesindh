<?php

namespace App\Models;

use App\Traits\Translatable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder; // Required for global scope
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany; // Add this line
use OwenIt\Auditing\Contracts\Auditable;

class Category extends Model implements Auditable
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
        static::addGlobalScope('ordered', function (Builder $builder) {
            $builder->orderBy('order', 'asc')->orderBy('name', 'asc');
        });
    }

    /**
     * Get the parent of the category.
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'parent_id', 'id');
    }

    /**
     * Get the children of the category.
     */
    public function children(): HasMany
    {
        return $this->hasMany(Category::class, 'parent_id', 'id');
    }

    /**
     * The posts that belong to the category.
     */
    public function posts(): BelongsToMany
    {
        return $this->belongsToMany(Post::class, 'post_categories');
    }

    /**
     * Get all content that belongs to this category (polymorphic).
     */
    public function content()
    {
        return $this->morphToMany(
            DynamicContent::class,
            'categorizable',
            'content_categories',
            'category_id',
            'categorizable_id'
        )->using(ContentCategory::class);
    }

    /**
     * Get content by specific content type.
     */
    public function contentByType($contentType)
    {
        return $this->morphToMany(
            DynamicContent::class,
            'categorizable',
            'content_categories',
            'category_id',
            'categorizable_id'
        )
        ->using(ContentCategory::class)
        ->where('content_type', $contentType);
    }

    /**
     * Get all content categories relationships.
     */
    public function contentCategories()
    {
        return $this->hasMany(ContentCategory::class);
    }

    public function pages()
    {
        return $this->hasMany(Page::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Get all navigation items that link to this category.
     */
    public function navItems(): MorphMany
    {
        return $this->morphMany(NavigationItem::class, 'linkable', 'item_type', 'item_id');
    }

    /**
     * Get all navigation items that link to this category.
     */
    public function navigationItems(): MorphMany
    {
        return $this->morphMany(NavigationItem::class, 'linkable', 'item_type', 'item_id');
    }
}
