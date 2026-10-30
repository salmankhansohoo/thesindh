<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $permission, ?string $teamId = null): Response
    {
        if (!Auth::check()) {
            return redirect()->route('login');
        }

        $user = Auth::user();
        $team = null;

        if ($teamId && $teamId !== 'null') {
            $team = \App\Models\Team::find($teamId);
            if (!$team) {
                abort(404, 'Team not found');
            }
        }

        // "a|b" grants access when the user holds any one of the listed permissions.
        $permissions = array_filter(explode('|', $permission));
        $granted = collect($permissions)->contains(fn (string $slug) => $user->hasPermission($slug, $team));

        if (! $granted) {
            if ($permission === 'access-admin' && $user->isAccountPending()) {
                return redirect()->route('account.pending');
            }

            if ($permission === 'access-admin' && $user->isAccountRejected()) {
                return redirect()->route('account.rejected');
            }

            if ($permission === 'access-admin' && $user->isAccountSuspended()) {
                return redirect()->route('account.suspended');
            }

            abort(403, 'You do not have permission to access the admin area.');
        }

        return $next($request);
    }
}
