<?php

namespace App\Http\Controllers\Admin;

use Carbon\Carbon;
use App\Models\User;
use Inertia\Inertia;
use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class BrowserSessionController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'sessions';

    private function getAuthUser(): User
    {
        return Auth::user();
    }

    public function index(Request $request)
    {
        $this->checkPermission(['access-admin']);

        $user = $this->getAuthUser();
        $sessions = [];

        if (config('session.driver') === 'database') {
            $sessionRecords = DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->getAuthIdentifier())
                ->orderBy('last_activity', 'desc')
                ->get();

            foreach ($sessionRecords as $session) {
                $sessions[] = [
                    'id' => $session->id ?? '',
                    'agent' => $this->formatAgent($session->user_agent ?? ''),
                    'ip' => $session->ip_address ?? '',
                    'lastActive' => $session->last_activity ? Carbon::createFromTimestamp($session->last_activity)->diffForHumans() : '',
                    'isCurrent' => ($session->id ?? '') === $request->session()->getId(),
                ];
            }
        }

        return Inertia::render('UserAccount/Sessions', [
            'user' => $user,
            'sessions' => $sessions,
        ]);
    }


    protected function formatAgent($userAgent)
    {
        if (empty($userAgent)) {
            return ['device' => 'Unknown', 'browser' => 'Unknown'];
        }

        $agent = new \Jenssegers\Agent\Agent();
        $agent->setUserAgent($userAgent);

        return [
            'device' => $agent->device() ? $agent->device() : ($agent->isDesktop() ? 'Desktop' : 'Unknown'),
            'platform' => $agent->platform() ? $agent->platform() : 'Unknown',
            'browser' => $agent->browser() ? $agent->browser() : 'Unknown',
        ];
    }    public function logoutOtherDevices(Request $request)
    {
        $this->checkPermission(['access-admin']);

        $request->validate([
            'password' => 'required|current_password',
        ]);

        Auth::logoutOtherDevices($request->password);

        $this->deleteSessionFromDatabase($request);

        return back()->with('success', 'All other sessions have been terminated successfully.');
    }

    public function destroySession(Request $request, $sessionId)
    {
        $this->checkPermission(['access-admin']);

        $this->deleteSessionFromDatabase($request);

        return back()->with('success', 'Session terminated successfully.');
    }


    private function deleteSessionFromDatabase(Request $request)
    {
        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $request->user()->getAuthIdentifier())
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }
    }
}
