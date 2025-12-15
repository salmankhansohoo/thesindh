<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use App\Models\LoginHistory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Jenssegers\Agent\Agent;

class AdminLoginHistoryController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'login-history';

    public function index(Request $request)
    {
        $this->checkPermission(['view-login-history']);

        /** @var \App\Models\User $user */
        $user = Auth::user();

        $query = LoginHistory::with('user');

        $isSuperAdmin = $user->cmsRoles->contains('name', 'Super Admin');
        $isAdmin = $user->cmsRoles->contains('name', 'Admin');

        if ($isSuperAdmin) {
            // Super Admin sees all login history.
        } elseif ($isAdmin) {
            // Admin sees all login history except for Super Admins.
            $superAdminIds = User::whereHas('cmsRoles', function ($q) {
                $q->where('name', 'Super Admin');
            })->pluck('id');

            $query->where(function ($q) use ($superAdminIds) {
                $q->where('user_type', '!=', User::class)
                  ->orWhereNotIn('user_id', $superAdminIds);
            });
        } else {
            // Other users see only their own login history.
            $query->where('user_id', $user->id)
                  ->where('user_type', get_class($user));
        }

        $loginHistory = $query->select([
                'id',
                'user_id',
                'user_type',
                'ip_address',
                'user_agent',
                'login_at',
                'login_successful'
            ])
            ->latest('login_at')
            ->paginate($request->input('per_page', 10))
            ->through(function ($item) {
                $agent = new Agent();
                $agent->setUserAgent($item->user_agent);

                $item->login_at_diff = $item->login_at?->diffForHumans();
                $item->logout_at_diff = $item->logout_at?->diffForHumans();
                $item->device_info = [
                    'device' => $agent->device() ?: 'Unknown',
                    'platform' => $agent->platform() ?: 'Unknown',
                    'browser' => $agent->browser() ?: 'Unknown',
                ];

                $item->status = [
                    'success' => $item->login_successful ?? true,
                    'ip' => $item->ip_address ?: 'Unknown IP'
                ];

                $item->username = $item->user?->name ?? 'Unknown User';

                return $item;
            });

        return Inertia::render('Admin/Settings/LoginHistory', [
            'loginHistory' => $loginHistory
        ]);
    }
}
