<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller as BaseController;
use Illuminate\Support\Facades\Gate;

/**
 * @deprecated Use HasPermissionChecking trait instead of this controller
 */
abstract class ResourceController extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    /**
     * The resource name for permission checking.
     */
    protected string $resourceName;

    /**
     * Custom action to permission mappings.
     */
    protected array $actionPermissions = [];

    /**
     * Default action to permission verb mappings.
     */
    protected array $defaultActionMap = [
        'index' => 'view',
        'show' => 'view',
        'create' => 'create',
        'store' => 'create',
        'edit' => 'edit',
        'update' => 'edit',
        'destroy' => 'delete',
    ];

    public function __construct()
    {
        $this->middleware(function (Request $request, $next) {
            $this->checkResourcePermission($request);
            return $next($request);
        });
    }

    /**
     * Check if the current user has permission for the current action.
     */
    protected function checkResourcePermission(Request $request): void
    {
        if (!auth()->check()) {
            abort(401, 'Authentication required');
        }

        $action = $request->route()->getActionMethod();
        $permission = $this->getPermissionForAction($action);

        // Use the user's hasPermission method directly for more reliable results
        if (!auth()->user()->hasPermission($permission)) {
            abort(403, "Insufficient permissions to {$this->getActionVerb($action)} {$this->resourceName}");
        }
    }

    /**
     * Get the permission required for a specific action.
     */
    protected function getPermissionForAction(string $action): string
    {
        // Check custom mappings first
        if (isset($this->actionPermissions[$action])) {
            return $this->actionPermissions[$action];
        }

        // Use default mapping
        $verb = $this->defaultActionMap[$action] ?? 'view';

        return "{$verb}-{$this->resourceName}";
    }

    /**
     * Get human-readable action verb for error messages.
     */
    protected function getActionVerb(string $action): string
    {
        return $this->defaultActionMap[$action] ?? 'access';
    }

    /**
     * Set custom action permissions.
     */
    protected function setActionPermissions(array $permissions): void
    {
        $this->actionPermissions = array_merge($this->actionPermissions, $permissions);
    }
}
