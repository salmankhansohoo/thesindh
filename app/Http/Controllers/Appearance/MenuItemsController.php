<?php

namespace App\Http\Controllers\Appearance;

use Inertia\Inertia;
use Illuminate\Http\Request;
use App\Models\NavigationItem;
use App\Models\NavigationMenu;
use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Models\Post;
use App\Models\Category;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use App\Http\Requests\Appearance\StoreMenuRequest;
use App\Http\Requests\Appearance\UpdateMenuRequest;
use App\Http\Requests\Appearance\AddMenuItemRequest;
use App\Http\Requests\Appearance\UpdateMenuItemFieldsRequest;

class MenuItemsController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            // All menu item operations require edit-settings permission
            if (!Gate::allows('edit-settings')) {
                abort(403, 'Insufficient permissions to manage menu items');
            }

            return $next($request);
        });
    }
    public function index()
    {
        // Eager load items and their linkable polymorphic relationship
        $menus = NavigationMenu::with(['items' => function ($query) {
            $query->orderBy('order', 'asc')->with('page', 'post',  'category');
        }, 'items.linkable'])->get();

        return Inertia::render('Admin/Navigation/Index', [
            'menus' => $menus
        ]);
    }

    public function store(StoreMenuRequest $request)
    {
        $data = $request->validated();
        if (!empty($data['default']) && isset($data['type'])) {
            NavigationMenu::where('type', $data['type'])->update(['default' => false]);
        }
        NavigationMenu::create($data);
        return redirect()->route('admin.navigation.index');
    }

    public function update(UpdateMenuRequest $request, NavigationMenu $menu)
    {
        $data = $request->validated();
        if (!empty($data['default']) && isset($data['type'])) {
            NavigationMenu::where('type', $data['type'])->update(['default' => false]);
        } elseif (!empty($data['default']) && !isset($data['type'])) {
            NavigationMenu::where('type', $menu->type)->update(['default' => false]);
        }
        $menu->update($data);
        return redirect()->route('admin.navigation.index');
    }

    public function destroy(NavigationMenu $menu)
    {
        $menu->delete();
        return redirect()->route('admin.navigation.index');
    }

    public function addItem(AddMenuItemRequest $request, NavigationMenu $menu)
    {
        $data = $request->validated();
        $type = $data['type'];
        $parentId = $data['parent_id'] ?? null;
        $custom_classes = $data['custom_classes'] ?? null;
        $custom_html_id = $data['custom_html_id'] ?? null;
        $target = $data['target'] ?? null;

        if ($type === 'custom') {
            // Handle single 'custom' type item
            $label = $data['label'] ?? 'Custom Link';
            $url = $data['url'] ?? '#';
            $is_external = $data['is_external'] ?? false;

            $slugInput = $label ?? 'item-' . time() . '-' . \Str::random(4);
            $slug = \Str::slug($slugInput);
            $originalSlug = $slug;
            $i = 1;
            while (NavigationItem::where('slug', $slug)
                ->where('navigation_menu_id', $menu->id)
                ->exists()) {
                $slug = $originalSlug . '-' . $i++;
            }

            $order = NavigationItem::getNextOrder($menu->id, $parentId);

            $menu->items()->create([
                'label' => $label,
                'slug' => $slug,
                'url' => $url,
                'order' => $order,
                'target' => $target,
                'is_external' => $is_external,
                'item_id' => null, // No entity ID for custom links
                'item_type' => $type,
                'parent_id' => $parentId,
                'custom_classes' => $custom_classes,
                'custom_html_id' => $custom_html_id,
            ]);

        } else {
        // Handle other types (page, post, category) which expect item_ids
            $item_ids = $data['item_ids'] ?? null;
            if (!is_array($item_ids) || empty($item_ids)) {
                return redirect()->route('admin.appearance.menus')->with('error', 'No items selected to add for type ' . $type);
            }

            // Optional base label from request, might be used if you want all added items to share a custom label
            // instead of their entity's default. For now, we'll prioritize entity's label.
            $baseLabelOverride = $data['label'] ?? null;

            foreach ($item_ids as $entityId) {
                $label = $baseLabelOverride; // Start with override if provided
                $url = null;
                $is_external = false; // Default for entity types
                $item_type_for_db = $type; // Initialize item_type for DB with the input type

                if ($type === 'page' && $entityId) {
                    $page = Page::find($entityId);
                    if ($page) {
                        $label = $label ?: $page->title;
                        $url = $url ?: '/' . $page->slug; // Store path only
                    } else {
                        continue;
                    }
                } elseif ($type === 'post' && $entityId) {
                    $post = Post::find($entityId);
                    if ($post) {
                        $label = $label ?: $post->title;
                        $url = $url ?: '/posts/' . $post->slug; // Store path only
                    } else {
                        continue;
                    }
                } elseif (($type === 'category' || $type === 'category_archive') && $entityId) { // Ensure category_archive is handled
                    $category = Category::find($entityId);
                    if ($category) {
                        $label = $label ?: $category->name;
                        $url = $url ?: '/categories/' . $category->slug; // Store path only
                    } else {
                        continue;
                    }
                } else {
                    // Should not happen if type validation is correct and item_ids are for valid types
                    Log::warning("Skipping item due to unhandled type or missing entityId for type: {$type}, entityId: {$entityId}");
                    continue;
                }

                // If after entity lookup, label is still null (e.g. override was null and entity title was empty), provide a default.
                if (empty($label)) {
                    $label = $type . '-' . $entityId;
                }

                $slugInput = $label ?? 'item-' . time() . '-' . \Str::random(4);
                $slug = \Str::slug($slugInput);
                $originalSlug = $slug;
                $i = 1;
                while (NavigationItem::where('slug', $slug)
                    ->where('navigation_menu_id', $menu->id)
                    ->exists()) {
                    $slug = $originalSlug . '-' . $i++;
                }

                $order = NavigationItem::getNextOrder($menu->id, $parentId);

                $menu->items()->create([
                    'label' => $label,
                    'slug' => $slug,
                    'url' => $url,
                    'order' => $order,
                    'target' => $target, // Target applies to all items in this batch
                    'is_external' => $is_external,
                    'item_id' => $entityId,
                    'item_type' => $item_type_for_db, // Use the determined item_type for DB
                    'parent_id' => $parentId, // All items in this batch get the same parent
                    'custom_classes' => $custom_classes, // And same custom classes/ID
                    'custom_html_id' => $custom_html_id,
                ]);
            }
        }

        return redirect()->route('admin.appearance.menus');
    }

    public function updateItem(Request $request, NavigationItem $item)
    {
        $data = $request->validate([
            'label' => 'required|string|max:255',
            'url' => 'required|string|max:2048',
            'order' => 'integer|min:1'
        ]);
        $item->update($data);
        return redirect()->route('admin.appearance.menus');
    }

    public function updateItemFields(UpdateMenuItemFieldsRequest $request, NavigationItem $item)
    {
        $validatedData = $request->validated();
        Log::info('Validated data for item update:', $validatedData);

        // IMPORTANT: Ensure all fields in $allowedFields are in the $fillable array
        // in your App\Models\NavigationItem model. Otherwise, they will be silently ignored during mass update.
        // Example: protected $fillable = ['label', 'url', 'slug', 'order', 'target', 'is_external', 'item_id', 'item_type', 'parent_id', 'custom_classes', 'custom_html_id'];

        $updateData = [];
        $allowedFields = [
            'label', 'url', 'slug', 'order', 'target', 'is_external', 'item_id', 'item_type', 'parent_id',
            'custom_classes', 'custom_html_id'
        ];

        foreach ($allowedFields as $field) {
            if (array_key_exists($field, $validatedData)) {
                $updateData[$field] = $validatedData[$field];
            }
        }
        Log::info("Data prepared for update for item ID {$item->id}:", $updateData);

        // If parent_id is changed and order is not explicitly set, recalculate order
        if (array_key_exists('parent_id', $updateData) && $updateData['parent_id'] != $item->parent_id) {
            if (!array_key_exists('order', $validatedData)) {
                $updateData['order'] = NavigationItem::getNextOrder($item->navigation_menu_id, $updateData['parent_id']);
                Log::info("Recalculated order for item ID {$item->id}:", ['order' => $updateData['order']]);
            }
        }

        if (isset($updateData['slug']) && $updateData['slug'] && $updateData['slug'] !== $item->slug) {
            $originalSlug = \Str::slug($updateData['slug']);
            $slug = $originalSlug;
            $i = 1;
            $item->loadMissing('navigationMenu');

            if ($item->navigationMenu) {
                $menuPosition = $item->navigationMenu->position;
                while (
                    NavigationItem::where('slug', $slug)
                        ->where('id', '!=', $item->id)
                        ->whereHas('navigationMenu', function ($query) use ($menuPosition) {
                            $query->where('position', $menuPosition);
                        })->exists()
                ) {
                    $slug = $originalSlug . '-' . $i++;
                }
                $updateData['slug'] = $slug;
                Log::info("Updated slug for item ID {$item->id}:", ['slug' => $updateData['slug']]);
            } else {
                Log::warning("NavigationMenu not loaded for NavigationItem ID: {$item->id} during slug update. Slug may not be unique across menu positions.");
            }

        } elseif (array_key_exists('slug', $updateData) && empty($updateData['slug'])) { // Check array_key_exists for explicit empty slug
            $labelForSlug = $updateData['label'] ?? $item->label;
            if (!empty($labelForSlug)) {
                $updateData['slug'] = \Str::slug($labelForSlug);
            } else {
                $updateData['slug'] = \Str::slug('item');
            }
            Log::info("Generated slug for item ID {$item->id} due to empty input:", ['slug' => $updateData['slug']]);
        }


        if (!empty($updateData)) {
            Log::info("Attempting to update item ID {$item->id} with data:", $updateData);
            $updateResult = $item->update($updateData);
            Log::info("Update result for item ID {$item->id}: " . ($updateResult ? 'Success' : 'Failed or no changes'));
            Log::info("Item attributes after update attempt for ID {$item->id}:", $item->fresh()->toArray()); // Get fresh data from DB
        } else {
            Log::info("No data to update for item ID {$item->id}.");
        }

        if (session()->has('errors')) {
            Log::error('Validation errors during item update:', session('errors')->toArray());
            return back()->withErrors(session('errors'))->withInput();
        }

        return back()->with('success', 'Menu item updated.');
    }

    public function destroyItem(NavigationItem $item)
    {
        $item->delete();
        return redirect()->route('admin.appearance.menus');
    }

    public function updateSequence(Request $request, NavigationMenu $menu)
    {
        $request->validate([
            'items_order' => 'required|array',
            'items_order.*.id' => 'required|integer|exists:navigation_items,id',
            'items_order.*.order' => 'required|integer|min:1',
            'items_order.*.parent_id' => 'nullable|integer|exists:navigation_items,id',
        ]);

        $itemsOrderFromFrontend = $request->input('items_order', []);

        if (empty($itemsOrderFromFrontend)) {
            return back()->with('error', 'No items provided for sequence update.');
        }

        // Group items by parent_id to validate and ensure order is unique per parent
        $groupedItems = [];
        foreach ($itemsOrderFromFrontend as $itemData) {
            $parentId = $itemData['parent_id'] ?? null;
            $groupedItems[$parentId === null ? 'root' : $parentId][] = $itemData['order'];
        }

        foreach ($groupedItems as $parentId => $orders) {
            if (count($orders) !== count(array_unique($orders))) {
                // Log::error("Duplicate order values for parent_id: {$parentId}", ['orders' => $orders]);
                return back()->with('error', 'Duplicate order values detected for the same parent.');
            }
        }

        \DB::beginTransaction();
        try {
            foreach ($itemsOrderFromFrontend as $itemData) {
                $item = NavigationItem::where('id', $itemData['id'])
                                      ->where('navigation_menu_id', $menu->id) // Ensure item belongs to the menu
                                      ->first();

                if ($item) {
                    $newParentId = $itemData['parent_id'] ?? null;
                    // Prevent setting parent_id to itself
                    if ($newParentId !== null && $newParentId == $item->id) {
                        // Log::warning("Attempted to set item ID {$item->id} as its own parent.");
                        continue; // Skip this update or handle error
                    }

                    $item->order = $itemData['order'];
                    $item->parent_id = $newParentId;
                    $item->save();
                } else {
                    // Log::warning("Item not found or does not belong to menu.", ['item_id' => $itemData['id'], 'menu_id' => $menu->id]);
                }
            }
            \DB::commit();
        } catch (\Exception $e) {
            \DB::rollBack();
            Log::error('Error updating menu sequence: ' . $e->getMessage());
            return back()->with('error', 'Failed to update menu sequence. ' . $e->getMessage());
        }

        return back()->with('success', 'Menu sequence updated.');
    }
}
