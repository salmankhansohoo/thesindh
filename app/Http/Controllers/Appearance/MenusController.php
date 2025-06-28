<?php

namespace App\Http\Controllers\Appearance;

use App\Http\Controllers\Controller;
use App\Models\NavigationMenu;
use App\Models\NavigationItem;
use App\Models\Page;
use App\Models\Post;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class MenusController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            // All menu operations require edit-settings permission
            if (!Gate::allows('edit-settings')) {
                abort(403, 'Insufficient permissions to manage menus');
            }

            return $next($request);
        });
    }
    public function index()
    {
        $menus = NavigationMenu::with([
            'items' => function ($query) {
                // Order top-level items directly on the initial relationship query
                $query->orderBy('order', 'asc');

                // Define the recursive loading logic for NavigationItem children
                $loadChildrenRecursivelyWithRelations = function ($childQuery) use (&$loadChildrenRecursivelyWithRelations) {
                    // $childQuery is for NavigationItem->children
                    // The NavigationItem::children() relationship already has orderBy('order')
                    // So, no need to repeat $childQuery->orderBy('order', 'asc') here.
                    $childQuery->with([
                        'page',
                        'post',
                        'category',
                        'children' => $loadChildrenRecursivelyWithRelations
                    ]);
                };

                // Eager load relations for the top-level items
                $query->with([
                    'page',
                    'post',
                    'category',
                    'children' => $loadChildrenRecursivelyWithRelations
                ]);
            }
        ])->get();

        $pages = Page::all(['id', 'title', 'slug', 'status']);
        $posts = Post::all(['id', 'title', 'slug', 'status']);
        $categories = Category::all(['id', 'name', 'slug']);

        return Inertia::render('Admin/Appearance/Menus', [
            'menus' => $menus,
            'pages' => $pages,
            'posts' => $posts,
            'categories' => $categories,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'type' => 'required',
            'default' => 'boolean',
            'slug' => 'nullable|string',
            'description' => 'nullable|string',
            'icon' => 'nullable|string',
            'position' => 'nullable|string',
            'is_active' => 'boolean',
            'is_custom' => 'boolean',
            'is_primary' => 'boolean',
        ]);
        $slug = $data['slug'] ?? \Str::slug($data['name']);
        $originalSlug = $slug;
        $i = 1;
        while (NavigationMenu::where('slug', $slug)->exists()) {
            $slug = $originalSlug . '-' . $i++;
        }
        $data['slug'] = $slug;

        if (!empty($data['default'])) {
            NavigationMenu::where('type', $data['type'])->update(['default' => false]);
        }
        NavigationMenu::create($data);
        return redirect()->route('admin.appearance.menus');
    }

    public function update(Request $request, NavigationMenu $menu)
    {
        $data = $request->validate([
            'name' => 'required',
            'type' => 'required',
            'default' => 'boolean',
            'slug' => 'nullable|string',
            'description' => 'nullable|string',
            'icon' => 'nullable|string',
            'position' => 'nullable|string',
            'is_active' => 'boolean',
            'is_custom' => 'boolean',
            'is_primary' => 'boolean',
        ]);
        $slug = $data['slug'] ?? \Str::slug($data['name']);
        $originalSlug = $slug;
        $i = 1;
        while (NavigationMenu::where('slug', $slug)->where('id', '!=', $menu->id)->exists()) {
            $slug = $originalSlug . '-' . $i++;
        }
        $data['slug'] = $slug;

        if (!empty($data['default'])) {
            NavigationMenu::where('type', $data['type'])->update(['default' => false]);
        }
        $menu->update($data);
        return redirect()->route('admin.appearance.menus');
    }

    public function updateName(Request $request, NavigationMenu $menu)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
        ]);
        $slug = \Str::slug($data['name']);
        $originalSlug = $slug;
        $i = 1;
        while (NavigationMenu::where('slug', $slug)->where('id', '!=', $menu->id)->exists()) {
            $slug = $originalSlug . '-' . $i++;
        }
        $menu->update([
            'name' => $data['name'],
            'slug' => $slug,
        ]);
        return back()->with('success', 'Menu name updated.');
    }

    public function updateMenuFields(Request $request, NavigationMenu $menu)
    {
        $fields = [
            'name', 'default', 'description', 'icon', 'position',
            'is_active', 'is_custom', 'is_primary',
        ];
        $data = $request->only($fields);
        $update = [];

        if (isset($data['name'])) {
            $update['name'] = $data['name'];
            $slug = \Str::slug($data['name']);
            $originalSlug = $slug;
            $i = 1;
            while (NavigationMenu::where('slug', $slug)->where('id', '!=', $menu->id)->exists()) {
                $slug = $originalSlug . '-' . $i++;
            }
            $update['slug'] = $slug;
        }

        foreach (['description', 'icon', 'position', 'is_active', 'is_custom', 'is_primary'] as $field) {
            if (array_key_exists($field, $data)) {
                $update[$field] = $data[$field];
            }
        }

        if (isset($data['default']) && $data['default']) {
            NavigationMenu::where('type', $menu->type)->update(['default' => false]);
            $update['default'] = true;
        }

        if (!empty($update)) {
            $menu->update($update);
        }

        return back()->with('success', 'Menu updated.');
    }

    public function destroy(NavigationMenu $menu)
    {
        $menu->delete();
        return redirect()->route('admin.appearance.menus');
    }

    // Menu Items CRUD
    public function addItem(Request $request, NavigationMenu $menu)
    {
        $data = $request->validate([
            'type' => 'required|string',
            'item_id' => 'nullable|integer',
            'label' => 'nullable|string|max:255',
            'url' => 'nullable|string|max:2048',
            'order' => 'integer',
            'target' => 'nullable|string|max:50',
            'is_external' => 'nullable|boolean',
        ]);

        $labelInput = $data['label'] ?? null;
        $urlInput = $data['url'] ?? null;
        $target = $data['target'] ?? null;
        $is_external = $data['is_external'] ?? false;
        $item_type = $data['type'];
        $entity_id = $data['item_id'] ?? null;

        $finalLabel = $labelInput;
        $finalUrl = $urlInput;
        $finalIsExternal = $is_external;

        if ($item_type === 'custom') {
            $finalLabel = $labelInput ?: 'Custom Link';
            $finalUrl = $urlInput ?: '#';
        } elseif ($item_type === 'page' && $entity_id) {
            $page = Page::find($entity_id);
            if ($page) {
                $finalLabel = $labelInput ?: $page->title;
                $finalUrl = $urlInput ?: '/pages/' . $page->slug;
                $finalIsExternal = false;
            } else {
                return back()->with('error', 'Page not found.');
            }
        } elseif ($item_type === 'post' && $entity_id) {
            $post = Post::find($entity_id);
            if ($post) {
                $finalLabel = $labelInput ?: $post->title;
                $finalUrl = $urlInput ?: '/posts/' . $post->slug;
                $finalIsExternal = false;
            } else {
                return back()->with('error', 'Post not found.');
            }
        } elseif ($item_type === 'category' && $entity_id) {
            $category = Category::find($entity_id);
            if ($category) {
                $finalLabel = $labelInput ?: $category->name;
                $finalUrl = $urlInput ?: '/categories/' . $category->slug;
                $finalIsExternal = false;
            } else {
                return back()->with('error', 'Category not found.');
            }
        } elseif ($entity_id === null && $item_type !== 'custom') {
             return back()->with('error', 'Item ID is required for type ' . $item_type);
        }

        // Generate unique slug for the item
        $slugInputBase = $finalLabel ?? 'item';
        $slug = \Str::slug($slugInputBase);
        $originalSlug = $slug;
        $i = 1;
        while ($menu->items()->where('slug', $slug)->exists()) {
            $slug = $originalSlug . '-' . $i++;
        }

        $menu->items()->create([
            'label' => $finalLabel,
            'slug' => $slug,
            'url' => $finalUrl,
            'order' => $data['order'] ?? 0,
            'target' => $target,
            'is_external' => $finalIsExternal,
            'item_id' => ($item_type === 'custom') ? null : $entity_id,
            'item_type' => $item_type,
        ]);
        return redirect()->route('admin.appearance.menus');
    }

    public function updateItem(Request $request, NavigationItem $item)
    {
        $data = $request->validate([
            'label' => 'required',
            'url' => 'required',
            'order' => 'integer'
        ]);
        $item->update($data);
        return redirect()->route('admin.appearance.menus');
    }

    public function updateItemFields(Request $request, NavigationItem $item)
    {
        $fields = [
            'label', 'url', 'slug', 'order', 'target', 'is_external', 'item_id', 'item_type'
        ];
        $data = $request->only($fields);
        $update = [];

        foreach ($fields as $field) {
            if (array_key_exists($field, $data)) {
                $update[$field] = $data[$field];
            }
        }

        if (isset($update['slug']) && $update['slug']) {
            // Ensure slug is unique for this menu
            $originalSlug = $update['slug'];
            $slug = $originalSlug;
            $i = 1;
            while (
                NavigationItem::where('slug', $slug)
                    ->where('id', '!=', $item->id)
                    ->where('navigation_menu_id', $item->navigation_menu_id)
                    ->exists()
            ) {
                $slug = $originalSlug . '-' . $i++;
            }
            $update['slug'] = $slug;
        }

        if (!empty($update)) {
            $item->update($update);
        }

        return back()->with('success', 'Menu item updated.');
    }

    public function destroyItem(NavigationItem $item)
    {
        $item->delete();
        return redirect()->route('admin.appearance.menus');
    }
}
