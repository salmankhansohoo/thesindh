<?php

namespace App\Http\Controllers\Appearance;

use App\Http\Controllers\Controller;
use App\Models\NavigationMenu;
use App\Models\NavigationItem;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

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
                        'category',
                        'children' => $loadChildrenRecursivelyWithRelations
                    ]);
                };

                // Eager load relations for the top-level items
                $query->with([
                    'category',
                    'children' => $loadChildrenRecursivelyWithRelations
                ]);
            }
        ])->get();

        $categories = Category::all(['id', 'name', 'slug']);

        // Fetch all content types and attach their published dynamic content entries from their respective tables
        $contentTypes = \App\Models\ContentType::all();
        $contentTypes->transform(function ($ct) {
            if ($ct->table_name && Schema::hasTable($ct->table_name)) {
                $entries = app(\App\Services\Entries\EntryTable::class)->query($ct->table_name)
                    ->whereNull('deleted_at')
                    ->where('status', 'published')
                    ->orderByDesc('created_at')
                    ->get();
                $ct->dynamic_contents = $entries;
            } else {
                $ct->dynamic_contents = [];
            }
            return $ct;
        });

        return Inertia::render('Admin/Appearance/Menus', [
            'menus' => $menus,
            'categories' => $categories,
            'contentTypes' => $contentTypes,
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
            'item_ids' => 'nullable|array',
            'item_ids.*' => 'integer',
            'label' => 'nullable',
            'slug' => 'nullable',
            'url' => 'nullable',
            'order' => 'nullable',
            'target' => 'nullable|string|max:50',
            'is_external' => 'nullable|boolean',
            'parent_id' => 'nullable|integer',
        ]);

        $item_type = $data['type'];
        $target = $data['target'] ?? null;
        $is_external = $data['is_external'] ?? false;
        $parent_id = $data['parent_id'] ?? null;

        $itemsToAdd = [];
        if (!empty($data['item_ids'])) {
            $labels = is_array($data['label']) ? $data['label'] : [$data['label']];
            $slugs = is_array($data['slug']) ? $data['slug'] : [$data['slug']];
            $urls = is_array($data['url']) ? $data['url'] : [$data['url']];
            $orders = is_array($data['order']) ? $data['order'] : [$data['order']];
            foreach ($data['item_ids'] as $idx => $entity_id) {
                $itemsToAdd[] = [
                    'item_id' => $entity_id,
                    'label' => $labels[$idx] ?? null,
                    'slug' => $slugs[$idx] ?? null,
                    'url' => $urls[$idx] ?? null,
                    'order' => $orders[$idx] ?? null,
                ];
            }
        } elseif (!empty($data['item_id'])) {
            $itemsToAdd[] = [
                'item_id' => $data['item_id'],
                'label' => $data['label'] ?? null,
                'slug' => $data['slug'] ?? null,
                'url' => $data['url'] ?? null,
                'order' => $data['order'] ?? null,
            ];
        } else if ($item_type === 'custom') {
            $itemsToAdd[] = [
                'item_id' => null,
                'label' => $data['label'] ?? 'Custom Link',
                'slug' => $data['slug'] ?? \Str::slug($data['label'] ?? 'Custom Link'),
                'url' => $data['url'] ?? '#',
                'order' => $data['order'] ?? 0,
            ];
        } else if ($item_type === 'category' && !empty($data['item_id'])) {
            $category = Category::find($data['item_id']);
            if ($category) {
                $itemsToAdd[] = [
                    'item_id' => $category->id,
                    'label' => $data['label'] ?? $category->name,
                    'slug' => $data['slug'] ?? $category->slug,
                    'url' => $data['url'] ?? '/categories/' . $category->slug,
                    'order' => $data['order'] ?? 0,
                ];
            } else {
                return back()->with('error', 'Category not found.');
            }
        } else {
            return back()->with('error', 'Item ID is required for type ' . $item_type);
        }

        foreach ($itemsToAdd as $item) {
            $finalLabel = $item['label'] ?? 'Item';
            $finalSlug = $item['slug'] ?? \Str::slug($finalLabel);
            $finalUrl = $item['url'] ?? '#';
            $finalOrder = $item['order'] ?? 0;

            // Ensure unique slug within this menu
            $originalSlug = $finalSlug;
            $slug = $finalSlug;
            $i = 1;
            while ($menu->items()->where('slug', $slug)->exists()) {
                $slug = $originalSlug . '-' . $i++;
            }

            $menu->items()->create([
                'label' => $finalLabel,
                'slug' => $slug,
                'url' => $finalUrl,
                'order' => $finalOrder,
                'target' => $target,
                'is_external' => $is_external,
                'item_id' => $item['item_id'],
                'item_type' => $item_type,
                'parent_id' => $parent_id,
            ]);
        }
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
