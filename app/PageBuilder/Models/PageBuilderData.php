<?php

namespace App\PageBuilder\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\User;

class PageBuilderData extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'model_type',
        'model_id',
        'content_type',
        'content_id',
        'title',
        'slug',
        'content',
        'settings',
        'status',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'content' => 'array',
        'settings' => 'array',
    ];

    /**
     * Get the user who created this builder data.
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who last updated this builder data.
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Scope to get builder data for a specific content type and ID.
     */
    public function scopeForContent($query, string $contentType, int $contentId)
    {
        return $query->where('content_type', $contentType)
                    ->where('content_id', $contentId);
    }

    /**
     * Get builder data for a page.
     */
    public static function forPage(int $pageId)
    {
        return static::forContent('page', $pageId)->first();
    }

    /**
     * Get builder data for a post.
     */
    public static function forPost(int $postId)
    {
        return static::forContent('post', $postId)->first();
    }

    /**
     * Get builder data for dynamic content.
     */
    public static function forDynamicContent(int $dynamicContentId)
    {
        return static::forContent('dynamic-content', $dynamicContentId)->first();
    }

    /**
     * Get the parent model that owns this builder data.
     */
    public function model()
    {
        return $this->morphTo();
    }
} 