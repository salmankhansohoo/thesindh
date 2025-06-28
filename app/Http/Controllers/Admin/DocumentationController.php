<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DocumentationController extends Controller
{
    public function index()
    {
        return Inertia::render('Documentation/Index');
    }

    public function installation()
    {
        return Inertia::render('Documentation/Installation');
    }

    public function features()
    {
        return Inertia::render('Documentation/Features');
    }

    public function components()
    {
        return Inertia::render('Documentation/Components');
    }
}
