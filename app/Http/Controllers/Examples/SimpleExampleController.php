<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;

class SimpleExampleController extends Controller
{
    public function __construct()
    {
        // One line replaces 20+ lines of permission checking!
        $this->middleware('resource.permission:posts');
    }
}
