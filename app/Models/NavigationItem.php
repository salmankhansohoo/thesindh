<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use OwenIt\Auditing\Contracts\Auditable;

class NavigationItem extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'navigation_menu_id',
        'parent_id',
        'label',
        'url',
        'slug',
        'order',
        'target',
        'is_external',
        'item_id',
        'item_type',
        'custom_classes',
        'custom_html_id',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array
     */
    protected $appends = ['page_item', 'post_item', 'category_item'];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array
     */
    protected $hidden = ['page', 'post', 'category'];

    protected $casts = [
        'is_external' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($item) {
            // Recursively delete children
            foreach ($item->children as $child) {
                $child->delete();
            }
        });
    }

    // Define relationships to specific item types
    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class, 'item_id');
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class, 'item_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'item_id');
    }

    // Accessors for appended attributes
    public function getPageItemAttribute()
    {
        // Only return page if item_type is 'page' and the relation is loaded
        if ($this->item_type === 'page' && $this->relationLoaded('page')) {
            return $this->getRelation('page');
        }
        return null;
    }

    public function getPostItemAttribute()
    {
        if ($this->item_type === 'post' && $this->relationLoaded('post')) {
            return $this->getRelation('post');
        }
        return null;
    }

    public function getCategoryItemAttribute()
    {
        // Handle both 'category' and 'category_archive' if they map to the Category model
        if (($this->item_type === 'category' || $this->item_type === 'category_archive') && $this->relationLoaded('category')) {
            return $this->getRelation('category');
        }
        return null;
    }

    public function menu(): BelongsTo
    {
        return $this->belongsTo(NavigationMenu::class, 'navigation_menu_id');
    }

    /**
     * Get the navigation menu that owns the item.
     */
    public function navigationMenu(): BelongsTo
    {
        return $this->belongsTo(NavigationMenu::class, 'navigation_menu_id');
    }

    /**
     * Get the parent navigation item.
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(NavigationItem::class, 'parent_id');
    }

    /**
     * Get the children navigation items.
     */
    public function children(): HasMany
    {
        return $this->hasMany(NavigationItem::class, 'parent_id')
                    ->orderBy('order');
    }

    /**
     * Get the next available order for a new item.
     *
     * @param int $navigationMenuId
     * @param int|null $parentId
     * @return int
     */
    public static function getNextOrder(int $navigationMenuId, ?int $parentId = null): int
    {
        $maxOrder = self::where('navigation_menu_id', $navigationMenuId)
            ->where('parent_id', $parentId)
            ->max('order');

        return ($maxOrder === null) ? 1 : $maxOrder + 1;
    }
}
