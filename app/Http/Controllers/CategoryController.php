<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use App\Traits\HasPermissionChecking; // Import the trait

class CategoryController extends Controller
{
    use HasPermissionChecking; // Use the trait

    // Define the resource name for permissions.
    // Previously used 'posts', now specific to 'categories'.
    protected string $permissionResourceName = 'categories';

    public function __construct()
    {
        // Old middleware $this->middleware('resource.permission:posts'); removed
    }

    public function index(): \Illuminate\Http\RedirectResponse
    {
        // Categories belong to a content type and are managed from its list (Content › type › Categories).
        return redirect()->route('admin.content-manager.index')->with('info', 'Categories are managed per content type: open a content type and choose Categories.');
    }

    public function create(): \Illuminate\Http\RedirectResponse
    {
        // Categories belong to a content type and are managed from its list (Content › type › Categories).
        return redirect()->route('admin.content-manager.index')->with('info', 'Categories are managed per content type: open a content type and choose Categories.');
    }

    public function store(Request $request)
    {
        $this->checkPermission('create-categories'); // create-categories

        $request->validate([
            'name' => 'required|string|max:255|unique:categories,name',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'parent_id' => 'nullable|integer|exists:categories,id', // Ensure parent_id is integer
            'order' => 'nullable|integer',
        ]);

        $slug = $request->slug ?: Str::slug($request->name);
        if (Category::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . uniqid();
        }

        Category::create([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->filled('parent_id') ? $request->parent_id : null, // Handle empty string for parent_id
            'order' => $request->order ?? 0,
            'created_by' => Auth::id(),
        ]);

        return redirect()->route('admin.categories.index')->with('success', 'Category created successfully.');
    }

    public function show(Category $category): \Illuminate\Http\RedirectResponse
    {
        // Categories belong to a content type and are managed from its list (Content › type › Categories).
        return redirect()->route('admin.content-manager.index')->with('info', 'Categories are managed per content type: open a content type and choose Categories.');
    }

    public function edit(Category $category): \Illuminate\Http\RedirectResponse
    {
        // Categories belong to a content type and are managed from its list (Content › type › Categories).
        return redirect()->route('admin.content-manager.index')->with('info', 'Categories are managed per content type: open a content type and choose Categories.');
    }

    public function update(Request $request, Category $category)
    {
        $this->checkPermission('edit-categories'); // edit-categories

        $descendantIds = $this->getDescendantIds($category);

        $request->validate([
            'name' => 'required|string|max:255|unique:categories,name,' . $category->id,
            'slug' => 'nullable|string|max:255|unique:categories,slug,' . $category->id,
            'parent_id' => [
                'nullable',
                'integer', // Ensure parent_id is integer
                'exists:categories,id',
                Rule::notIn(array_merge([$category->id], $descendantIds)), // Cannot be self or a descendant
            ],
            'order' => 'nullable|integer',
        ]);

        $slug = $request->slug ?: Str::slug($request->name);
        if ($category->slug !== $slug && Category::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . $category->id;
        }

        $category->update([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->filled('parent_id') ? $request->parent_id : null, // Handle empty string for parent_id
            'order' => $request->order ?? $category->order,
            'updated_by' => Auth::id(),
        ]);

        return redirect()->route('admin.categories.index')->with('success', 'Category updated successfully.');
    }

    public function destroy(Category $category)
    {
        $this->checkPermission('delete-categories'); // delete-categories

        // Children will be cascaded deleted due to onDelete('cascade') in migration
        // or their parent_id will be set to null if you change it to onDelete('set null')
        // and make parent_id nullable in children's definition.
        // For now, cascade is fine for a strict hierarchy.
        $category->delete();
        return redirect()->route('admin.categories.index')->with('success', 'Category deleted successfully.');
    }

    /**
     * Get all descendant IDs of a category.
     * @param Category $category
     * @return array
     */
    protected function getDescendantIds(Category $category): array
    {
        $ids = [];
        foreach ($category->children()->with('children')->get() as $child) {
            $ids[] = $child->id;
            if ($child->children->isNotEmpty()) {
                $ids = array_merge($ids, $this->getDescendantIds($child));
            }
        }
        return $ids;
    }
}
