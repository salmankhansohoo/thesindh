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

    public function index()
    {
        $this->checkPermission('view-categories'); // view-categories

        // Define a recursive function for eager loading children with their parents, ordered
        $loadHierarchy = function ($query) use (&$loadHierarchy) {
            $query->with([
                // Recursively load children using the same logic
                'children' => $loadHierarchy,
                // Load the parent for each category in the current level of the hierarchy
                'parent'
            ])
            ->withCount('posts') // Add posts count for children
            // Order children at the current level
            ->orderBy('order', 'asc')
            ->orderBy('name', 'asc');
        };

        // Fetch root categories (where parent_id is null)
        // Eager load their children (and subsequent descendants) using the defined hierarchy loader
        // Also load the parent for the root categories (which will be null but consistent)
        $displayCategories = Category::whereNull('parent_id')
            ->with([
                'children' => $loadHierarchy, // Start the recursive loading for children of root categories
                'parent'                      // Load parent for root categories
            ])
            ->withCount('posts') // Add posts count
            // Order the root categories themselves
            ->orderBy('order', 'asc')
            ->orderBy('name', 'asc')
            ->get();

        // All categories for the parent selection dropdown in the create/edit form
        $allCategoriesForForm = Category::select('id', 'name', 'parent_id', 'order')
                                        ->orderBy('order', 'asc')
                                        ->orderBy('name', 'asc')
                                        ->get()
                                        ->map(fn($category) => [
                                            'id' => $category->id,
                                            'name' => $category->name,
                                            'parent_id' => $category->parent_id,
                                            'order' => $category->order,
                                        ]);

        return Inertia::render('Admin/Categories/Index', [
            'categories' => $displayCategories,
            'allCategoriesForForm' => $allCategoriesForForm,
        ]);
    }

    public function create()
    {
        $this->checkPermission('create-categories'); // create-categories

        $allCategoriesForForm = Category::select('id', 'name', 'parent_id', 'order')
                                        ->orderBy('order', 'asc')
                                        ->orderBy('name', 'asc')
                                        ->get()
                                        ->map(fn($category) => [
                                            'id' => $category->id,
                                            'name' => $category->name,
                                            'parent_id' => $category->parent_id,
                                            'order' => $category->order,
                                        ]);
        return Inertia::render('Admin/Categories/Create', [
            'categories' => $allCategoriesForForm,
        ]);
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

    public function show(Category $category)
    {
        $this->checkPermission('view-categories'); // view-categories

        // Eager load posts related to this category.
        // Paginate posts if you expect many.
        $category->load(['posts' => function ($query) {
            $query->latest()->paginate(15); // Example: Paginate posts
        }]);

        // Pass the category model. The 'posts' relationship is now loaded onto it.
        return Inertia::render('Admin/Categories/Show', [
            'category' => $category,
        ]);
    }

    public function edit(Category $category)
    {
        $this->checkPermission('edit-categories'); // edit-categories

        $category->load('parent'); // Eager load parent for display
        $allCategoriesForForm = Category::select('id', 'name', 'parent_id', 'order')
                                      ->where('id', '!=', $category->id)
                                      ->whereNotIn('id', $this->getDescendantIds($category))
                                      ->orderBy('order', 'asc')
                                      ->orderBy('name', 'asc')
                                      ->get()->map(fn($cat) => [
                                          'id' => $cat->id,
                                          'name' => $cat->name,
                                          'parent_id' => $cat->parent_id,
                                          'order' => $cat->order,
                                      ]);
        return Inertia::render('Admin/Categories/Edit', [
            'category' => $category,
            'categories' => $allCategoriesForForm,
        ]);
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
