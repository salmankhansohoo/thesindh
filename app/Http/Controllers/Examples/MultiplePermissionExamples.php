<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;

/**
 * Example Controller showing multiple permission checking scenarios.
 * This file is for reference only and not meant to be used in production.
 */
class MultiplePermissionExamples extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'articles';

    /**
     * Example 1: Single permission check
     * User must have 'view-articles' permission
     */
    public function viewOnly()
    {
        $this->checkPermission('view');

        // Controller logic...
        return "User has 'view-articles' permission";
    }

    /**
     * Example 2: Multiple permission check with OR logic
     * User must have either 'create-articles' OR 'edit-articles' permission
     */
    public function createOrEdit()
    {
        $this->checkPermission(['create', 'edit']);

        // Controller logic...
        return "User has either 'create-articles' OR 'edit-articles' permission";
    }

    /**
     * Example 3: Multiple permission checks in sequence
     * User must have both 'edit-articles' AND 'delete-articles' permissions
     */
    public function editAndDelete()
    {
        // Both checks must pass for the user to proceed
        $this->checkPermission('edit');
        $this->checkPermission('delete');

        // Controller logic...
        return "User has BOTH 'edit-articles' AND 'delete-articles' permissions";
    }

    /**
     * Example 4: Role-based access with fallback permission
     * Common pattern for admin-level actions with fallback
     */
    public function adminAction()
    {
        // User needs either the admin permission or specifically the publish permission
        $this->checkPermission(['admin', 'publish']);

        // Controller logic...
        return "User has either 'admin-articles' OR 'publish-articles' permission";
    }

    /**
     * Example 5: Custom permission that doesn't follow the resource pattern
     */
    public function customPermission()
    {
        // For permissions that don't follow the {verb}-{resource} pattern
        $this->authorizeAction('manage-site-settings');

        // Controller logic...
        return "User has 'manage-site-settings' permission";
    }

    /**
     * Example 6: Complex workflow scenario
     * Different permissions allow different levels of access
     */
    public function processSubmission(Request $request)
    {
        // Basic access check - anyone with these permissions can see the page
        $this->checkPermission(['view', 'edit', 'approve']);

        // Then perform specific checks based on the requested action
        $action = $request->input('action');

        switch ($action) {
            case 'save-draft':
                $this->checkPermission('edit');
                return "Saved as draft";

            case 'submit-for-review':
                $this->checkPermission('edit');
                return "Submitted for review";

            case 'publish':
                $this->checkPermission(['publish', 'admin']);
                return "Published!";

            case 'reject':
                $this->checkPermission('approve');
                return "Rejected submission";

            default:
                return "Unknown action";
        }
    }
}
