<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class AdvancedResourcePermissionMiddleware
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, string $config): Response
    {
        if (!Auth::check()) {
            return redirect()->route('login');
        }

        // Parse configuration: resource:action1=permission1,action2=permission2
        // Example: media:storeFolder=upload-media,deleteFolder=delete-media
        $parts = explode(':', $config);
        $resource = $parts[0];
        $customMappings = [];

        if (isset($parts[1])) {
            $mappings = explode(',', $parts[1]);
            foreach ($mappings as $mapping) {
                [$action, $permission] = explode('=', $mapping);
                $customMappings[trim($action)] = trim($permission);
            }
        }

        $action = $request->route()->getActionMethod();
        $permission = $this->getPermissionForAction($resource, $action, $customMappings);

        // Use the user's hasPermission method directly for more reliable results
        if (!Auth::user()->hasPermission($permission)) {
            abort(403, "Insufficient permissions to {$this->getActionVerb($action)} {$resource}");
        }

        return $next($request);
    }

    /**
     * Map controller actions to permission patterns with custom overrides.
     */
    protected function getPermissionForAction(string $resource, string $action, array $customMappings = []): string
    {
        // Check custom mappings first
        if (isset($customMappings[$action])) {
            return $customMappings[$action];
        }

        // Default action mapping
        $actionMap = [
            'index' => 'view',
            'show' => 'view',
            'create' => 'create',
            'store' => 'create',
            'edit' => 'edit',
            'update' => 'edit',
            'destroy' => 'delete',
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
        ];

        return $verbMap[$action] ?? 'access';
    }
}
