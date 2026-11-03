<?php

namespace App\Models\Entries;

use App\Models\ContentType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A category or tag, for one content type or (content_type_id empty) for all of them.
 */
class Term extends Model
{
    use SoftDeletes;

    public const KINDS = ['category', 'tag'];

    protected $fillable = [
        'kind', 'content_type_id', 'parent_id', 'slug', 'name', 'description', 'translations', 'icon', 'color', 'meta', 'order', 'is_active', 'legacy_id',
    ];

    protected $casts = [
        'translations' => 'array',
        'meta' => 'array',
        'is_active' => 'boolean',
        'order' => 'integer',
    ];

    protected static function booted(): void
    {
        static::saving(fn (self $term) => $term->scope_key = $term->content_type_id ?? 0);
    }

    public function contentType(): BelongsTo
    {
        return $this->belongsTo(ContentType::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('order');
    }

    public function entries(): BelongsToMany
    {
        return $this->belongsToMany(Entry::class, 'entry_terms')->withPivot('order');
    }

    /** Terms usable by a content type: its own and the global ones. */
    public function scopeForType(Builder $query, ContentType|int $type): Builder
    {
        $typeId = $type instanceof ContentType ? $type->getKey() : $type;

        return $query->where(fn (Builder $scope) => $scope->whereNull('content_type_id')->orWhere('content_type_id', $typeId));
    }

    /** The name in a language, falling back to the base name. */
    public function nameIn(string $locale): string
    {
        return $this->translations[$locale]['name'] ?? $this->name;
    }
}
