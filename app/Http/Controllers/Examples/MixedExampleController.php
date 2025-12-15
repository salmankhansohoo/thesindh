<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MixedExampleController extends Controller
{
    public function __construct()
    {
        $this->middleware('resource.permission:posts')->only(['index', 'show', 'store', 'update', 'destroy']);
        $this->middleware('permission:admin-posts')->only(['adminPanel', 'systemSettings']);
        $this->middleware('role:admin')->only(['dangerousAction']);
    }

    public function adminPanel() { /* Requires admin-posts permission */ }
    public function systemSettings() { /* Requires admin-posts permission */ }
    public function dangerousAction() { /* Requires admin role */ }
}
