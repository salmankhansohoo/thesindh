<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $role, ?string $teamId = null): Response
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

        // Handle pipe-separated roles (e.g., "admin|super-admin")
        $roles = explode('|', $role);
        $hasAnyRole = false;

        foreach ($roles as $roleName) {
            if ($user->hasRole(trim($roleName), $team)) {
                $hasAnyRole = true;
                break;
            }
        }

        if (!$hasAnyRole) {
            abort(403, 'Insufficient permissions');
        }

        return $next($request);
    }
}
