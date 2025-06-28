<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use App\Http\Controllers\ResourceController;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;

/**
 * Example 1: Simple Resource Permission Middleware
 * Perfect for standard CRUD operations
 */
class SimpleExampleController extends Controller
{
    public function __construct()
    {
        // One line replaces 20+ lines of permission checking!
        $this->middleware('resource.permission:posts');
    }

    // Standard actions automatically mapped:
    // index() → requires 'view-posts' permission
    // store() → requires 'create-posts' permission
    // update() → requires 'edit-posts' permission
    // destroy() → requires 'delete-posts' permission
}

/**
 * Example 2: Advanced Resource Permission Middleware
 * Perfect for controllers with custom actions
 */
class AdvancedExampleController extends Controller
{
    public function __construct()
    {
        // Handles standard actions + custom mappings
        $this->middleware('resource.permission.advanced:media:publish=publish-posts,archive=edit-posts,restore=edit-posts');
    }

    // Standard actions work automatically
    // Custom actions use the defined mappings:
    // publish() → requires 'publish-posts' permission
    // archive() → requires 'edit-posts' permission
    // restore() → requires 'edit-posts' permission

    public function publish(Request $request) { /* ... */ }
    public function archive(Request $request) { /* ... */ }
    public function restore(Request $request) { /* ... */ }
}

/**
 * Example 3: Trait-Based Approach (NEW RECOMMENDED METHOD)
 * Perfect for explicit, maintainable permission checking
 */
class TraitExampleController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'posts';

    public function index()
    {
        $this->checkPermission('view');
        // Rest of method...
    }

    public function store(Request $request)
    {
        $this->checkPermission('create');
        // Rest of method...
    }

    public function edit(Request $request)
    {
        // Example with multiple permissions - requires either permission
        $this->checkPermission(['edit', 'create']);
        // Rest of method...
    }

    public function publish(Request $request)
    {
        // For custom actions, use authorizeAction with specific permission
        $this->authorizeAction('publish-posts');
        // Rest of method...
    }

    public function duplicate(Request $request)
    {
        // Can also override resource name if needed
        $this->authorizeAction('create', 'posts');
        // Rest of method...
    }
}

/**
 * Example 4: ResourceController Base Class (DEPRECATED)
 * Still works but trait-based approach is preferred
 */
class ResourceExampleController extends ResourceController
{
    protected string $resourceName = 'posts';

    public function __construct()
    {
        // Set custom permissions for non-standard actions
        $this->setActionPermissions([
            'publish' => 'publish-posts',
            'unpublish' => 'publish-posts',
            'duplicate' => 'create-posts',
            'bulk-delete' => 'delete-posts',
        ]);

        parent::__construct();
    }

    // All standard CRUD actions work automatically
    // Custom actions use the defined mappings
    public function publish(Request $request) { /* ... */ }
    public function unpublish(Request $request) { /* ... */ }
    public function duplicate(Request $request) { /* ... */ }
    public function bulkDelete(Request $request) { /* ... */ }
}

/**
 * Example 4: Route-Level Middleware (Alternative)
 * Apply in routes/web.php instead of controller
 */
class RouteLevelExampleController extends Controller
{
    // No constructor needed!
    // Permissions handled in routes/web.php:
    // Route::middleware(['resource.permission:posts'])->resource('posts', PostController::class);
}

/**
 * Example 5: Mixed Approach
 * Combine different methods for different route groups
 */
class MixedExampleController extends Controller
{
    public function __construct()
    {
        // Apply different middleware to different actions
        $this->middleware('resource.permission:posts')->only(['index', 'show', 'store', 'update', 'destroy']);
        $this->middleware('permission:admin-posts')->only(['adminPanel', 'systemSettings']);
        $this->middleware('role:admin')->only(['dangerousAction']);
    }

    public function adminPanel() { /* Requires admin-posts permission */ }
    public function systemSettings() { /* Requires admin-posts permission */ }
    public function dangerousAction() { /* Requires admin role */ }
}
