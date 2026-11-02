<?php

namespace App\Models\Concerns;

use App\Services\Access\AccessService;

/**
 * For roles, permissions and who holds them: saving or deleting one makes AccessService read
 * everyone's access again on the next request.
 */
trait FlushesAccessCache
{
    protected static function bootFlushesAccessCache(): void
    {
        static::saved(fn () => app(AccessService::class)->flush());
        static::deleted(fn () => app(AccessService::class)->flush());
    }
}
