<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckRoleOrPermission
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $roleOrPermission, ?string $teamId = null): Response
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

        // Check if it's a role or permission
        if (!$user->hasRole($roleOrPermission, $team) && !$user->hasPermission($roleOrPermission, $team)) {
            abort(403, 'Insufficient permissions');
        }

        return $next($request);
    }
}
