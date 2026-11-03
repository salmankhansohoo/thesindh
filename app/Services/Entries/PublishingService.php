<?php

namespace App\Services\Entries;

use App\Models\Entries\Entry;
use App\Models\Entries\EntryTransition;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Status changes and publication dates for shared entries (L-01, L-04). Every change is logged in
 * entry_transitions with who made it and why.
 *
 * Dates follow the rules of the old tables (EntryPublishing): first_published_at is set once;
 * published_at is kept across unpublish and republish; saving as draft never erases a date.
 * Publishing with a future date makes the entry "scheduled". A scheduled entry becomes visible when
 * its date arrives even before entries:publish-scheduled marks it published, so nothing depends
 * on the cron job running exactly on time.
 */
class PublishingService
{
    /** Which status may follow which (the editorial workflow). */
    public const FLOW = [
        'draft' => ['submitted', 'published', 'scheduled', 'archived'],
        'submitted' => ['in_review', 'changes_requested', 'approved', 'published', 'scheduled', 'draft'],
        'in_review' => ['changes_requested', 'approved', 'published', 'scheduled'],
        'changes_requested' => ['submitted', 'draft'],
        'approved' => ['published', 'scheduled', 'changes_requested'],
        'scheduled' => ['published', 'draft', 'archived'],
        'published' => ['draft', 'archived'],
        'archived' => ['draft'],
    ];

    public function canMove(string $from, string $to): bool
    {
        return $from === $to || in_array($to, self::FLOW[$from] ?? [], true);
    }

    /**
     * Move an entry to a status (publishing with a future date schedules it), log it, and set dates.
     */
    public function transition(Entry $entry, string $to, ?int $actorId, ?string $comment = null, ?string $requestedPublishedAt = null): Entry
    {
        $from = $entry->status;
        $requested = filled($requestedPublishedAt) ? Carbon::parse($requestedPublishedAt) : null;

        if ($to === 'published' && ($requested ?? $entry->published_at)?->isFuture()) {
            $to = 'scheduled';
        }
        if ($to === 'scheduled' && ! ($requested ?? $entry->published_at)?->isFuture()) {
            $to = 'published'; // nothing to wait for
        }

        if (! $this->canMove($from, $to)) {
            throw ValidationException::withMessages(['status' => __('admin.entries.invalid_transition', ['from' => $from, 'to' => $to])]);
        }

        DB::transaction(function () use ($entry, $from, $to, $actorId, $comment, $requested) {
            $entry->forceFill(['status' => $to, ...$this->dates($entry, $to, $requested, $actorId)])->save();

            if ($from !== $to || $comment) {
                EntryTransition::create(['entry_id' => $entry->id, 'from_status' => $from, 'to_status' => $to, 'actor_id' => $actorId, 'comment' => $comment]);
            }
        });

        return $entry;
    }

    /**
     * Date columns for an entry saved with $status (also used when creating).
     *
     * @return array<string, mixed>
     */
    public function dates(Entry $entry, string $status, ?Carbon $requested, ?int $actorId): array
    {
        $columns = [];
        if ($requested) {
            $columns['published_at'] = $requested;
        }

        if (! in_array($status, ['published', 'scheduled'], true)) {
            return $columns;
        }

        $wasLive = in_array($entry->getOriginal('status'), ['published', 'scheduled'], true) && $entry->exists;
        $publishedAt = $requested ?? $entry->published_at ?? now();

        if (! $wasLive) {
            $columns['published_at'] = $publishedAt;
            $columns['published_by'] = $actorId;
        }
        if ($status === 'published') {
            $columns['last_published_at'] = now();
            $columns['first_published_at'] = $entry->first_published_at ?? $publishedAt;
        }

        return $columns;
    }

    /**
     * Mark scheduled entries whose date has arrived as published. Returns how many changed.
     */
    public function publishDue(): int
    {
        $due = Entry::where('status', 'scheduled')->where('published_at', '<=', now())->get();
        foreach ($due as $entry) {
            $this->transition($entry, 'published', null, __('admin.entries.published_on_schedule'));
        }

        return $due->count();
    }
}
