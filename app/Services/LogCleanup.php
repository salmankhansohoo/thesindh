<?php

namespace App\Services;

use App\Models\AITranslationActivity;
use App\Models\LoginHistory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use OwenIt\Auditing\Models\Audit;

/**
 * Logs are kept until a Super Admin removes them (owner decision A2): older than a number of days,
 * or one entry at a time. Every removal is written to the application log.
 */
class LogCleanup
{
    /** @var array<string, class-string<\Illuminate\Database\Eloquent\Model>> */
    public const LOGS = [
        'audit' => Audit::class,
        'login' => LoginHistory::class,
        'ai' => AITranslationActivity::class,
    ];

    public function deleteOlderThan(string $log, int $days): int
    {
        $deleted = $this->query($log)->where('created_at', '<', now()->subDays($days))->delete();

        Log::notice('Log entries deleted', ['log' => $log, 'older_than_days' => $days, 'count' => $deleted, 'user_id' => Auth::id()]);

        return $deleted;
    }

    public function deleteOne(string $log, int $id): bool
    {
        $deleted = (bool) $this->query($log)->whereKey($id)->delete();

        if ($deleted) {
            Log::notice('Log entry deleted', ['log' => $log, 'id' => $id, 'user_id' => Auth::id()]);
        }

        return $deleted;
    }

    private function query(string $log): Builder
    {
        $model = self::LOGS[$log] ?? abort(404);

        return $model::query();
    }
}
