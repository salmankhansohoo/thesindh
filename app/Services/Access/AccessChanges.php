<?php

namespace App\Services\Access;

use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Writes and reads the access change log (roles plan §7): every change to a role's permissions or
 * allocation, or to a person's roles and exceptions, with who made it and before/after.
 */
class AccessChanges
{
    public function record(string $subjectType, int $subjectId, string $change, mixed $before, mixed $after): void
    {
        if ($before == $after) {
            return;
        }

        DB::table('access_changes')->insert([
            'actor_id' => Auth::id(),
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'change' => $change,
            'before' => json_encode($before),
            'after' => json_encode($after),
            'created_at' => now(),
        ]);
    }

    /**
     * @return list<array{id: int, actor: string|null, change: string, added: list<string>, removed: list<string>, at: string}>
     */
    public function for(string $subjectType, int $subjectId, int $limit = 50): array
    {
        return DB::table('access_changes')
            ->leftJoin('users', 'users.id', '=', 'access_changes.actor_id')
            ->where('subject_type', $subjectType)->where('subject_id', $subjectId)
            ->orderByDesc('access_changes.id')->limit($limit)
            ->get(['access_changes.id', 'users.name as actor', 'change', 'before', 'after', 'access_changes.created_at'])
            ->map(function ($row) {
                $before = collect(json_decode((string) $row->before, true) ?? [])->flatten()->map(fn ($v) => (string) $v);
                $after = collect(json_decode((string) $row->after, true) ?? [])->flatten()->map(fn ($v) => (string) $v);

                return [
                    'id' => (int) $row->id,
                    'actor' => $row->actor,
                    'change' => $row->change,
                    'added' => $after->diff($before)->values()->all(),
                    'removed' => $before->diff($after)->values()->all(),
                    'at' => (string) $row->created_at,
                ];
            })->all();
    }
}
