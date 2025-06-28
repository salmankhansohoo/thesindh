<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class ResourcePermissionMiddleware
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, string $resource): Response
    {
        if (!Auth::check()) {
            return redirect()->route('login');
        }

        $action = $request->route()->getActionMethod();
        $permission = $this->getPermissionForAction($resource, $action);

        // Use the user's hasPermission method directly for more reliable results
        if (!Auth::user()->hasPermission($permission)) {
            abort(403, "Insufficient permissions to {$this->getActionVerb($action)} {$resource}");
        }

        return $next($request);
    }

    /**
     * Map controller actions to permission patterns.
     */
    protected function getPermissionForAction(string $resource, string $action): string
    {
        $actionMap = [
            'index' => 'view',
            'show' => 'view',
            'create' => 'create',
            'store' => 'create',
            'edit' => 'edit',
            'update' => 'edit',
            'destroy' => 'delete',

            // Custom actions - add more as needed
            'storeFolder' => 'upload',
            'updateFolder' => 'edit',
            'deleteFolder' => 'delete',
        ];

        $verb = $actionMap[$action] ?? 'view';

        return "{$verb}-{$resource}";
    }

    /**
     * Get human-readable action verb for error messages.
     */
    protected function getActionVerb(string $action): string
    {
        $verbMap = [
            'index' => 'view',
            'show' => 'view',
            'create' => 'create',
            'store' => 'create',
            'edit' => 'edit',
            'update' => 'edit',
            'destroy' => 'delete',
            'storeFolder' => 'upload',
            'updateFolder' => 'edit',
            'deleteFolder' => 'delete',
        ];

        return $verbMap[$action] ?? 'access';
    }
}
