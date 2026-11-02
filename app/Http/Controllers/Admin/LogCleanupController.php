<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\LogCleanup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Super Admin clean-up of the audit log, login history and AI activity (Settings › Audit Logs,
 * Settings › Login History).
 */
class LogCleanupController extends Controller
{
    public function __construct(private LogCleanup $logs) {}

    public function purge(Request $request, string $log): RedirectResponse
    {
        $this->authorizeSuperAdmin($request, $log);

        $days = (int) $request->validate(['days' => ['required', 'integer', 'min:1', 'max:36500']])['days'];
        $deleted = $this->logs->deleteOlderThan($log, $days);

        return redirect()->back()->with('success', trans_choice(
            '{0} Nothing was older than :days days.|{1} Deleted 1 entry older than :days days.|[2,*] Deleted :count entries older than :days days.',
            $deleted,
            ['count' => $deleted, 'days' => $days],
        ));
    }

    public function destroy(Request $request, string $log, int $id): RedirectResponse
    {
        $this->authorizeSuperAdmin($request, $log);

        return redirect()->back()->with(...$this->logs->deleteOne($log, $id)
            ? ['success', 'Entry deleted.']
            : ['error', 'That entry no longer exists.']);
    }

    private function authorizeSuperAdmin(Request $request, string $log): void
    {
        abort_unless($request->user()?->isSuperAdmin(), 403, 'Only a Super Admin can delete log entries.');
        abort_unless(array_key_exists($log, LogCleanup::LOGS), 404);
    }
}
