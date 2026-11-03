<?php

namespace App\Models\Entries;

use App\Models\ContentType;
use App\Models\User;
use App\Services\Access\AccessService;
use App\Services\UserContentVisibilityService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * One piece of content of any type (decision F1). Values that are the same in every language live
 * in `data`; titles, slugs and translatable fields live in one localisation per language. Every
 * save writes a revision (RevisionService); the audit log records only metadata.
 */
class Entry extends Model implements Auditable
{
    use HasUuids, SoftDeletes, \OwenIt\Auditing\Auditable;

    public const STATUSES = ['draft', 'submitted', 'in_review', 'changes_requested', 'approved', 'scheduled', 'published', 'archived'];

    protected $fillable = [
        'content_type_id', 'status', 'author_id', 'assignee_id', 'first_published_at', 'published_at', 'last_published_at',
        'locked_by', 'locked_at', 'data', 'is_featured', 'comments_enabled', 'view_count', 'current_revision_id', 'legacy_id',
        'created_by', 'updated_by', 'published_by',
    ];

    protected $casts = [
        'data' => 'array',
        'is_featured' => 'boolean',
        'comments_enabled' => 'boolean',
        'view_count' => 'integer',
        'first_published_at' => 'datetime',
        'published_at' => 'datetime',
        'last_published_at' => 'datetime',
        'locked_at' => 'datetime',
    ];

    /** Content lives in revisions; the audit log keeps who did what. */
    protected $auditExclude = ['data', 'view_count'];

    /** The uuid column is the generated one; the primary key stays an integer. */
    public function uniqueIds(): array
    {
        return ['uuid'];
    }

    public function contentType(): BelongsTo
    {
        return $this->belongsTo(ContentType::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    public function localizations(): HasMany
    {
        return $this->hasMany(EntryLocalization::class);
    }

    public function localization(string $locale): ?EntryLocalization
    {
        return $this->relationLoaded('localizations')
            ? $this->localizations->firstWhere('locale', $locale)
            : $this->localizations()->where('locale', $locale)->first();
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(EntryRevision::class)->orderByDesc('number');
    }

    public function currentRevision(): HasOne
    {
        return $this->hasOne(EntryRevision::class, 'id', 'current_revision_id');
    }

    public function terms(): BelongsToMany
    {
        return $this->belongsToMany(Term::class, 'entry_terms')->withPivot('order')->orderByPivot('order');
    }

    public function transitions(): HasMany
    {
        return $this->hasMany(EntryTransition::class)->latest('created_at');
    }

    public function editorialComments(): HasMany
    {
        return $this->hasMany(EntryComment::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(EntryAssignment::class);
    }

    /**
     * @param  ContentType|int|string  $type  model, id or api_id
     */
    public function scopeOfType(Builder $query, ContentType|int|string $type): Builder
    {
        if (is_string($type) && ! ctype_digit($type)) {
            return $query->whereHas('contentType', fn (Builder $types) => $types->where('api_id', $type));
        }

        return $query->where('content_type_id', $type instanceof ContentType ? $type->getKey() : (int) $type);
    }

    /**
     * What the public may see (the rule PublicEntryVisibility applies to the old tables): published
     * or scheduled, not trashed, its date has arrived, and its author's content isn't hidden.
     */
    public function scopePubliclyVisible(Builder $query): Builder
    {
        // A scheduled entry is public once its date arrives, even before its status catches up.
        $query->whereIn('entries.status', ['published', 'scheduled'])
            ->where(fn (Builder $date) => $date->whereNull('entries.published_at')->orWhere('entries.published_at', '<=', now()));

        app(UserContentVisibilityService::class)->applyPublicAuthorFilter($query->getQuery(), 'entries', 'author_id');

        return $query;
    }

    /**
     * Entries this person may see in the admin: content types allocated to them, and only their
     * own entries when they may edit nothing else.
     */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        $access = app(AccessService::class);

        $typeIds = $access->contentTypeIds($user);
        if ($typeIds !== null) {
            $query->whereIn('entries.content_type_id', $typeIds);
        }

        if (! $access->allows($user, 'content.edit_all') && ! $access->allows($user, 'content.review') && ! $access->allows($user, 'content.edit_assigned')) {
            $query->where('entries.author_id', $user->getKey());
        } elseif (! $access->allows($user, 'content.edit_all') && ! $access->allows($user, 'content.review')) {
            $query->where(fn (Builder $own) => $own->where('entries.author_id', $user->getKey())
                ->orWhereHas('assignments', fn (Builder $assigned) => $assigned->where('user_id', $user->getKey())));
        }

        return $query;
    }

    public function isPubliclyVisible(): bool
    {
        return in_array($this->status, ['published', 'scheduled'], true)
            && ! $this->trashed()
            && ($this->published_at === null || $this->published_at->isPast())
            && ! app(UserContentVisibilityService::class)->shouldHideAuthorContent($this->author_id);
    }

    public function isLocked(int $staleAfterMinutes = 5): bool
    {
        return $this->locked_by !== null && $this->locked_at !== null && $this->locked_at->gt(now()->subMinutes($staleAfterMinutes));
    }
}
