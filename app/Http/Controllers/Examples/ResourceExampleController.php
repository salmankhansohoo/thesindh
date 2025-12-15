<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\ResourceController;
use Illuminate\Http\Request;

class ResourceExampleController extends ResourceController
{
    protected string $resourceName = 'posts';

    public function __construct()
    {
        $this->setActionPermissions([
            'publish' => 'publish-posts',
            'unpublish' => 'publish-posts',
            'duplicate' => 'create-posts',
            'bulk-delete' => 'delete-posts',
        ]);

        parent::__construct();
    }

    public function publish(Request $request) { /* ... */ }
    public function unpublish(Request $request) { /* ... */ }
    public function duplicate(Request $request) { /* ... */ }
    public function bulkDelete(Request $request) { /* ... */ }
}
