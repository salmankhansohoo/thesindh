<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Jenssegers\Agent\Agent;
use OwenIt\Auditing\Models\Audit;

class AdminAuditController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'audits';

    public function index(Request $request)
    {
        $this->checkPermission(['view-audits']);

        /** @var \App\Models\User $user */
        $user = Auth::user();
        $query = Audit::with('user')->latest();

        $isSuperAdmin = $user->cmsRoles->contains('name', 'Super Admin');
        $isAdmin = $user->cmsRoles->contains('name', 'Admin');

        if ($isSuperAdmin) {
            // Super Admin sees all
        } elseif ($isAdmin) {
            // Admin sees all except Super Admin's activities
            $superAdminIds = User::whereHas('cmsRoles', function ($q) {
                $q->where('name', 'Super Admin');
            })->pluck('id');

            $query->where(function ($q) use ($superAdminIds) {
                $q->where('user_type', '!=', User::class)
                    ->orWhereNotIn('user_id', $superAdminIds);
            });
        } else {
            // Others see only their own
            $query->where('user_id', $user->id)
                ->where('user_type', get_class($user));
        }


        return inertia('Admin/Settings/AuditLogs', [
            'audits' => $query->paginate($request->input('per_page', 10))
        ]);
    }
}
