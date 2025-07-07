<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Template;
use App\Models\NavigationMenu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class TemplateController extends Controller
{
    public function index()
    {
        $templates = Template::with('menu')->orderByDesc('created_at')->get();
        return Inertia::render('Admin/Templates/Index', [
            'templates' => $templates,
        ]);
    }

    public function create()
    {
        $menus = NavigationMenu::all();
        return Inertia::render('Admin/Templates/Create', [
            'menus' => $menus,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|string|max:50',
            'content' => 'required',
            'menu_id' => 'nullable|exists:navigation_menus,id',
            'is_active' => 'boolean',
            'meta' => 'nullable|array',
        ]);
        $validated['created_by'] = Auth::id();
        $validated['updated_by'] = Auth::id();
        Template::create($validated);
        return redirect()->route('admin.appearance.templates.index')->with('success', 'Template created successfully.');
    }

    public function edit(Template $template)
    {
        $menus = NavigationMenu::all();
        return Inertia::render('Admin/Templates/Edit', [
            'template' => $template,
            'menus' => $menus,
        ]);
    }

    public function update(Request $request, Template $template)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|string|max:50',
            'content' => 'required',
            'menu_id' => 'nullable|exists:navigation_menus,id',
            'is_active' => 'boolean',
            'meta' => 'nullable|array',
        ]);
        $validated['updated_by'] = Auth::id();
        $template->update($validated);
        return redirect()->route('admin.appearance.templates.index')->with('success', 'Template updated successfully.');
    }

    public function destroy(Template $template)
    {
        $template->delete();
        return redirect()->route('admin.appearance.templates.index')->with('success', 'Template deleted successfully.');
    }

    public function show(Template $template)
    {
        $template->load('menu');
        return Inertia::render('Admin/Templates/Show', [
            'template' => $template,
        ]);
    }
} 