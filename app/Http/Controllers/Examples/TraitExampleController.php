<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;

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
        $this->checkPermission(['edit', 'create']);
    }

    public function publish(Request $request)
    {
        $this->authorizeAction('publish-posts');
    }

    public function duplicate(Request $request)
    {
        $this->authorizeAction('create', 'posts');
    }
}
