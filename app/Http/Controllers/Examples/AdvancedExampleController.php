<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class AdvancedExampleController extends Controller
{
    public function __construct()
    {
        // Handles standard actions + custom mappings
        $this->middleware('resource.permission.advanced:media:publish=publish-posts,archive=edit-posts,restore=edit-posts');
    }

    public function publish(Request $request) { /* ... */ }
    public function archive(Request $request) { /* ... */ }
    public function restore(Request $request) { /* ... */ }
}
