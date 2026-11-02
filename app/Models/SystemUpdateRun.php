<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One migration or seeder run from Admin › Database updates or `php artisan app:update`.
 */
class SystemUpdateRun extends Model
{
    protected $fillable = [
        'type',
        'target',
        'status',
        'source',
        'migrations',
        'output',
        'duration_ms',
        'user_id',
        'started_at',
        'finished_at',
    ];

    protected $casts = [
        'migrations' => 'array',
        'duration_ms' => 'integer',
        'started_at' => 'datetime',
        'finished_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
