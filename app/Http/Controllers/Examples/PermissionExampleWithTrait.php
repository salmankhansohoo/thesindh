<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Permission;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;

/**
 * Example Controller showing the new permission checking trait.
 */
class PermissionExampleWithTrait extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'categories';

    /**
     * Display a listing of categories.
     */
    public function index()
    {
        // Check for a single permission
        $this->checkPermission('view');

        $categories = Category::paginate(10);

        return view('categories.index', ['categories' => $categories]);
    }

    /**
     * Show the form for creating a new category.
     */
    public function create()
    {
        // Check for a single permission
        $this->checkPermission('create');

        return view('categories.create');
    }

    /**
     * Store a newly created category.
     */
    public function store(Request $request)
    {
        // Check for multiple permissions (user needs to have at least one)
        $this->checkPermission(['create', 'edit']);

        // Category creation logic
        $category = Category::create($request->validated());

        return redirect()->route('categories.show', $category);
    }

    /**
     * Display the specified category.
     */
    public function show(Category $category)
    {
        // Check for 'view' permission for 'categories'
        $this->checkPermission('view');

        return view('categories.show', ['category' => $category]);
    }

    /**
     * Show the form for editing a category.
     */
    public function edit(Category $category)
    {
        // Check for 'edit' permission
        $this->checkPermission('edit');

        return view('categories.edit', ['category' => $category]);
    }

    /**
     * Update the specified category.
     */
    public function update(Request $request, Category $category)
    {
        // Check for 'edit' permission
        $this->checkPermission('edit');

        $category->update($request->validated());

        return redirect()->route('categories.show', $category);
    }

    /**
     * Remove the specified category.
     */
    public function destroy(Category $category)
    {
        // Check for 'delete' permission
        $this->checkPermission('delete');

        $category->delete();

        return redirect()->route('categories.index');
    }

    /**
     * Publish the category.
     */
    public function publish(Category $category)
    {
        // For custom permissions not following the standard {verb}-{resource} pattern
        $this->authorizeAction('publish-categories');

        $category->update(['status' => 'published']);

        return redirect()->route('categories.show', $category);
    }

    /**
     * Approve items in a category.
     */
    public function approveItems(Category $category)
    {
        // Using the authorizeAction method with a specific resource
        $this->authorizeAction('moderate', 'items');

        // Approve items logic

        return redirect()->route('categories.show', $category);
    }
}
