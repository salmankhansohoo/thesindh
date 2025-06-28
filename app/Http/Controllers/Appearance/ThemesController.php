<?php

namespace App\Http\Controllers\Appearance;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class ThemesController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            // Theme management requires edit-settings permission
            if (!Gate::allows('edit-settings')) {
                abort(403, 'Insufficient permissions to manage themes');
            }

            return $next($request);
        });
    }

    public function index()
    {
        // You can pass themes data here if needed
        return Inertia::render('Admin/Appearance/Themes');
    }
}
