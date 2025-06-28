<?php

namespace App\Models;

use App\Traits\Translatable;
use App\Traits\HasFrontendUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

class Page extends Model implements Auditable
{
    use HasFactory, SoftDeletes, Translatable, HasFrontendUrl, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'title',
        'slug',
        'user_id',
        'category_id',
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
        'content',
        'excerpt',
        'meta_title',
        'meta_description',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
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
        return $this->pageBuilderData()->where('content_type', 'page')->orderBy('created_at');
    }

    public function navigationItems(): MorphMany
    {
        return $this->morphMany(NavigationItem::class, 'linkable', 'item_type', 'item_id');
    }

    /**
     * Generate the frontend URL for this page
     */
    public function getFrontendUrl(): string
    {
        $urlService = app(\App\Services\UrlStructureService::class);
        return $urlService->generatePageUrl($this);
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
