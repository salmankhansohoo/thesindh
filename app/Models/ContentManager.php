<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use App\Traits\Translatable;
use OwenIt\Auditing\Contracts\Auditable;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContentManager extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable, SoftDeletes, Translatable;

    /**
     * @var string
     */
    protected $table = 'dynamic_contents';

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    protected $fillable = [
        'content_type_id',
        'entry_id',
        'data',
        'status',
        'created_by',
        'updated_by',
        'published_at',
        'published_by',
    ];

    /**
     * The attributes that should be cast to native types.
     *
     * @var array
     */
    protected $casts = [
        'data' => 'array',
        'content' => 'array',
        'meta' => 'array',
        'seo_settings' => 'array',
        'published_at' => 'datetime',
    ];

    /**
     * The attributes that should be mutated to dates.
     *
     * @var array
     */
    protected $dates = [
        'published_at',
        'deleted_at',
    ];

    /**
     * Create a new Eloquent model instance.
     *
     * @param  array  $attributes
     * @return void
     */
    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);

        if (isset($attributes['content_type_id'])) {
            $contentType = ContentType::find($attributes['content_type_id']);
            if ($contentType) {
                $this->setTable($contentType->table_name);
            }
        }
    }

    /**
     * Get the content type for this dynamic content.
     */
    public function contentType(): BelongsTo
    {
        return $this->belongsTo(ContentType::class);
    }

    /**
     * Get the user who created this content.
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who last updated this content.
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Get the user who published this content.
     */
    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    /**
     * Check if the content is published.
     */
    public function isPublished(): bool
    {
        return $this->status === 'published';
    }

    /**
     * Check if the content is draft.
     */
    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    /**
     * Check if the content is archived.
     */
    public function isArchived(): bool
    {
        return $this->status === 'archived';
    }

    /**
     * Publish the content.
     */
    public function publish(): bool
    {
        return $this->update([
            'status' => 'published',
            'published_at' => now(),
            'published_by' => Auth::id(),
        ]);
    }

    /**
     * Unpublish the content.
     */
    public function unpublish(): bool
    {
        return $this->update([
            'status' => 'draft',
            'published_at' => null,
            'published_by' => null,
        ]);
    }

    /**
     * Archive the content.
     */
    public function archive(): bool
    {
        return $this->update([
            'status' => 'archived',
        ]);
    }

    /**
     * Get a specific field value from the data.
     */
    public function getField(string $fieldName, $default = null)
    {
        return $this->data[$fieldName] ?? $default;
    }

    /**
     * Return translatable field api_ids from the content type definition.
     * Filters by text-like types (is_translatable flag is not reliable — defaults to false).
     */
    public function getTranslatableFields(): array
    {
        if (!$this->content_type_id) {
            return [];
        }
        return \App\Models\ContentTypeField::where('content_type_id', $this->content_type_id)
            ->whereIn('type', ['text', 'string', 'richtext', 'textarea', 'markdown', 'excerpt'])
            ->pluck('api_id')
            ->toArray();
    }

    /**
     * Set a specific field value in the data.
     */
    public function setField(string $fieldName, $value): void
    {
        $data = $this->data ?? [];
        $data[$fieldName] = $value;
        $this->data = $data;
    }

    /**
     * Get formatted data based on field types.
     */
    public function getFormattedData(): array
    {
        $contentType = $this->contentType;
        $fields = $contentType->contentTypeFields;
        $formattedData = [];

        foreach ($fields as $field) {
            $value = $this->getField($field->api_id);

            switch ($field->type) {
                case 'date':
                    $formattedData[$field->api_id] = $value ? \Carbon\Carbon::parse($value)->format('Y-m-d') : null;
                    break;

                case 'datetime':
                    $formattedData[$field->api_id] = $value ? \Carbon\Carbon::parse($value)->format('Y-m-d H:i:s') : null;
                    break;

                case 'time':
                    $formattedData[$field->api_id] = $value ? \Carbon\Carbon::parse($value)->format('H:i') : null;
                    break;

                case 'boolean':
                    $formattedData[$field->api_id] = (bool) $value;
                    break;

                case 'number':
                case 'integer':
                    $formattedData[$field->api_id] = $value !== null ? (int) $value : null;
                    break;

                case 'decimal':
                case 'float':
                    $formattedData[$field->api_id] = $value !== null ? (float) $value : null;
                    break;

                case 'json':
                    $formattedData[$field->api_id] = is_string($value) ? json_decode($value, true) : $value;
                    break;

                case 'media':
                    // TODO: Resolve media references
                    $formattedData[$field->api_id] = $value;
                    break;

                default:
                    $formattedData[$field->api_id] = $value;
                    break;
            }
        }

        return $formattedData;
    }

    /**
     * Scope to filter by status.
     */
    public function scopeByStatus($query, string $status)
    {
        return $query->where('status', $status);
    }

    /**
     * Scope to get published content.
     */
    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    /**
     * Scope to get draft content.
     */
    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    /**
     * Scope to get archived content.
     */
    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }

    /**
     * Get the page builder data for this dynamic content.
     */
    public function pageBuilderData()
    {
        return $this->morphMany(\App\PageBuilder\Models\PageBuilderData::class, 'model');
    }

    /**
     * Get the content blocks for this dynamic content.
     */
    public function contentBlocks()
    {
        return $this->pageBuilderData()->where('content_type', 'content-manager')->orderBy('created_at');
    }

    /**
     * Get the categories for this dynamic content (polymorphic).
     */
    public function categories()
    {
        return $this->morphToMany(
            Category::class,
            'categorizable',
            'content_categories',
            'categorizable_id',
            'category_id'
        )->using(ContentCategory::class);
    }

    /**
     * Get the tags for this dynamic content (polymorphic).
     */
    public function tags()
    {
        return $this->morphToMany(
            Tag::class,
            'taggable',
            'content_tags',
            'taggable_id',
            'tag_id'
        )->using(ContentTag::class);
    }

    /**
     * Get content categories relationships.
     */
    public function contentCategories()
    {
        return $this->hasMany(ContentCategory::class, 'categorizable_id')
            ->where('categorizable_type', static::class);
    }

    /**
     * Get content tags relationships.
     */
    public function contentTags()
    {
        return $this->hasMany(ContentTag::class, 'taggable_id')
            ->where('taggable_type', static::class);
    }

    /**
     * Sync categories for this content.
     */
    public function syncCategories($categoryIds, $contentType = null)
    {
        $categoryIds = is_array($categoryIds) ? $categoryIds : [$categoryIds];
        
        // Remove existing relationships
        $this->contentCategories()->delete();
        
        // Create new relationships
        foreach ($categoryIds as $categoryId) {
            if ($categoryId) {
                ContentCategory::create([
                    'category_id' => $categoryId,
                    'categorizable_type' => static::class,
                    'categorizable_id' => $this->id,
                    'content_type' => $contentType,
                ]);
            }
        }
    }

    /**
     * Sync tags for this content.
     */
    public function syncTags($tagIds, $contentType = null)
    {
        $tagIds = is_array($tagIds) ? $tagIds : [$tagIds];
        
        // Remove existing relationships
        $this->contentTags()->delete();
        
        // Create new relationships
        foreach ($tagIds as $tagId) {
            if ($tagId) {
                ContentTag::create([
                    'tag_id' => $tagId,
                    'taggable_type' => static::class,
                    'taggable_id' => $this->id,
                    'content_type' => $contentType,
                ]);
            }
        }
    }
}
