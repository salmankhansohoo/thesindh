<?php

namespace App\Traits;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Auth\Access\AuthorizationException;

/**
 * Trait to handle permission checking in controllers.
 *
 * Usage:
 * 1. Add `use HasPermissionChecking;` to your controller
 * 2. Define the resource name: `protected string $permissionResourceName = 'resources';`
 * 3. Use `$this->checkPermission('view')` for a single permission check
 * 4. For multiple permissions (OR logic - any permission grants access):
 *    `$this->checkPermission(['view', 'edit'])`
 * 5. For custom permissions, use `$this->authorizeAction('custom-permission-slug')`
 */
trait HasPermissionChecking
{
    /**
     * Default action to permission verb mappings.
     * e.g., 'index' maps to 'view' verb.
     */
    protected array $defaultActionVerbs = [
        'index'   => 'view',
        'show'    => 'view',
        'create'  => 'create',
        'store'   => 'create',
        'edit'    => 'edit',
        'update'  => 'edit',
        'destroy' => 'delete',
        // Added common verbs that might be used directly with authorizeVerb
        'view'    => 'view',
        // 'list'    => 'view', // Example if you use 'list' as an action/verb
    ];

    /**
     * Custom action to specific permission mappings.
     * This can be used if you prefer to map a controller method name
     * to a specific permission slug using $this->authorizeAction(__FUNCTION__);
     * However, the preferred approach is now to call authorizeVerb or authorizeAction directly with the verb/slug.
     */
    protected array $customActionPermissions = [];

    /**
     * Check if the user has permission for one or more actions on the current resource.
     * Each permission will be constructed as {verb}-{permissionResourceName}.
     * When passing an array of verbs, user must have at least ONE of them (OR condition).
     *
     * @param string|array $verbs One or more permission verbs (e.g., 'view', 'create', ['view', 'edit']).
     *                           When array is provided, user needs ANY ONE permission to be granted access.
     * @throws \Illuminate\Auth\Access\AuthorizationException
     * @throws \LogicException if User model is not set up or $permissionResourceName is not set.
     */
    public function checkPermission($verbs): void
    {
        if (!isset($this->permissionResourceName) || empty($this->permissionResourceName)) {
            throw new \LogicException(
                "The protected property \$permissionResourceName must be defined in " . get_class($this) .
                " when using checkPermission()."
            );
        }

        // If a single verb is passed as a string, convert it to an array
        $verbsArray = is_array($verbs) ? $verbs : [$verbs];

        // If only one verb is in the array, use the direct approach
        if (count($verbsArray) === 1) {
            $this->authorizeAction($verbsArray[0], $this->permissionResourceName);
            return;
        }

        // For multiple verbs, convert them to full permission slugs
        $permissionSlugs = [];
        $verbsForMessage = [];

        foreach ($verbsArray as $verb) {
            $permissionSlugs[] = $this->determinePermissionForAction($verb, $this->permissionResourceName);
            $verbsForMessage[] = $verb;
        }

        // Check if user has ANY of the permissions
        /** @var \App\Models\User $user */
        $user = Auth::user();

        if (!$user->hasAnyPermission($permissionSlugs)) {
            $message = "Insufficient permissions. You need at least one of these permissions: " .
                      implode(", ", array_map(fn($verb) => "{$verb} {$this->permissionResourceName}", $verbsForMessage)) .
                      ". Required permissions: " . implode(", ", $permissionSlugs);

            abort(403, $message);
        }
    }

    /**
     * @deprecated Use checkPermission() instead
     */
    public function authorizeVerb(string $verb): void
    {
        $this->checkPermission($verb);
    }

    /**
     * Authorize an action for the current resource or a specific permission slug.
     *
     * @param string $actionOrPermissionSlug The controller action name (e.g., 'index', 'store'),
     *                                     a verb (e.g., 'view', 'create'),
     *                                     OR a direct permission slug (e.g., 'view-dashboard').
     * @param string|null $resourceNameOverride Optional. If provided, this specific resource name is used
     *                                     to construct the permission (e.g., {verb}-{resourceNameOverride}).
     *                                     Typically used internally by authorizeVerb.
     * @throws \Illuminate\Auth\Access\AuthorizationException
     * @throws \LogicException if User model is not set up with hasPermission method.
     */
    public function authorizeAction(string $actionOrPermissionSlug, ?string $resourceNameOverride = null): void
    {
        if (!Auth::check()) {
            throw new AuthorizationException('User not authenticated.');
        }

        /** @var User|null $user */
        $user = Auth::user();
        if (!$user || !method_exists($user, 'hasPermission')) {
            throw new \LogicException('User model does not have a hasPermission method or user is not loaded correctly.');
        }

        $permission = $this->determinePermissionForAction($actionOrPermissionSlug, $resourceNameOverride);

        if (!$user->hasPermission($permission)) {
            $resourceContextForMessage = $resourceNameOverride ?: ($this->permissionResourceName ?? null);
            $verbForMessage = $this->defaultActionVerbs[$actionOrPermissionSlug] ?? $actionOrPermissionSlug;

            $message = "Insufficient permissions to {$verbForMessage}";
            // Only add resource context if it was likely a verb-based check for a resource
            if ($resourceContextForMessage && ($resourceNameOverride || isset($this->defaultActionVerbs[$actionOrPermissionSlug]))) {
                $message .= " {$resourceContextForMessage}";
            }
            $message .= ". Required permission: '{$permission}'";
            abort(403, $message);
        }
    }

    /**
     * Determine the permission string required for a specific action/verb or permission slug.
     *
     * @param string $actionOrPermissionSlug Action name, verb, or full permission slug.
     * @param string|null $resourceNameOverride Specific resource name to use (from authorizeVerb or direct call).
     * @return string The determined permission slug.
     * @throws \LogicException If a permission cannot be determined.
     */
    protected function determinePermissionForAction(string $actionOrPermissionSlug, ?string $resourceNameOverride = null): string
    {
        // If the slug already contains a dash, treat it as a full permission slug
        if (strpos($actionOrPermissionSlug, '-') !== false) {
            return $actionOrPermissionSlug;
        }

        // Case 1: A resource name override is given (typically from authorizeVerb OR direct call to authorizeAction with resource).
        // Here, $actionOrPermissionSlug is expected to be a VERB.
        if ($resourceNameOverride !== null) {
            $verb = $this->defaultActionVerbs[$actionOrPermissionSlug] ?? $actionOrPermissionSlug;
            return "{$verb}-{$resourceNameOverride}";
        }

        // Case 2: No resource override. $actionOrPermissionSlug could be an action name (mapped in defaultActionVerbs),
        // a custom mapped action (in customActionPermissions), or a direct permission slug.

        // 2a. Check custom action mappings (maps an action name to a specific permission slug)
        if (isset($this->customActionPermissions[$actionOrPermissionSlug])) {
            return $this->customActionPermissions[$actionOrPermissionSlug];
        }

        // 2b. Check if $actionOrPermissionSlug is an action name mapped in $defaultActionVerbs (e.g., 'index' -> 'view')
        // If so, construct permission using the controller's $permissionResourceName.
        if (isset($this->defaultActionVerbs[$actionOrPermissionSlug])) {
            $verb = $this->defaultActionVerbs[$actionOrPermissionSlug];
            if (!isset($this->permissionResourceName) || empty($this->permissionResourceName)) {
                throw new \LogicException(
                    "The protected property \$permissionResourceName must be defined in " . get_class($this) .
                    " when mapping action '{$actionOrPermissionSlug}' (verb '{$verb}') to a permission."
                );
            }
            return "{$verb}-{$this->permissionResourceName}";
        }

        // Case 3: Not in custom mappings, not an action in defaultActionVerbs with an implicit resource.
        // Assume $actionOrPermissionSlug is a direct permission slug (e.g., "view-dashboard", "manage-settings").
        return $actionOrPermissionSlug;
    }
}
