<?php

namespace App\Http\Controllers\Frontend;

use Inertia\Inertia;
use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;

class WelcomeController extends Controller
{
    use HasPermissionChecking; // Use the trait

    // Define the resource name for permissions.
    // Previously used 'posts', now specific to 'categories'.
    protected string $permissionResourceName = 'categories';

    public function __construct()
    {
        // Old middleware $this->middleware('resource.permission:posts'); removed
    }

    public function index()
    {
        return Inertia::render('Frontend/Welcome/Index', [
        ]);
    }
}
