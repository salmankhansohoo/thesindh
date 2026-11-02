<?php

namespace App\Http\Controllers;

use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Illuminate\Support\Str;
use App\Traits\HasPermissionChecking; // Import the trait
use Illuminate\Validation\Rule; // Import Rule

class TagController extends Controller
{
    use HasPermissionChecking; // Use the trait

    // Define the resource name for permissions.
    // Previously used 'posts', now specific to 'tags'.
    protected string $permissionResourceName = 'tags';

    public function __construct()
    {
        // Old middleware $this->middleware('resource.permission:posts'); removed
    }

    public function index(): \Illuminate\Http\RedirectResponse
    {
        // Tags belong to a content type and are managed from its list (Content › type › Tags).
        return redirect()->route('admin.content-manager.index')->with('info', 'Tags are managed per content type: open a content type and choose Tags.');
    }

    public function create(): \Illuminate\Http\RedirectResponse
    {
        // Tags belong to a content type and are managed from its list (Content › type › Tags).
        return redirect()->route('admin.content-manager.index')->with('info', 'Tags are managed per content type: open a content type and choose Tags.');
    }

    public function store(Request $request)
    {
        $this->checkPermission('create-tags');

        $request->validate([
            'name' => 'required|string|max:255|unique:tags,name',
            'slug' => 'nullable|string|max:255|unique:tags,slug',
            'parent_id' => 'nullable|integer|exists:tags,id',
            'order' => 'nullable|integer',
        ]);

        $slug = $request->slug ?: Str::slug($request->name);
        if (Tag::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . uniqid();
        }

        Tag::create([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->filled('parent_id') ? $request->parent_id : null,
            'order' => $request->order ?? 0,
            'created_by' => Auth::id(),
        ]);

        return redirect()->route('admin.tags.index')->with('success', 'Tag created successfully.');
    }

    public function show(Tag $tag): \Illuminate\Http\RedirectResponse
    {
        // Tags belong to a content type and are managed from its list (Content › type › Tags).
        return redirect()->route('admin.content-manager.index')->with('info', 'Tags are managed per content type: open a content type and choose Tags.');
    }

    public function edit(Tag $tag): \Illuminate\Http\RedirectResponse
    {
        // Tags belong to a content type and are managed from its list (Content › type › Tags).
        return redirect()->route('admin.content-manager.index')->with('info', 'Tags are managed per content type: open a content type and choose Tags.');
    }

    public function update(Request $request, Tag $tag)
    {
        $this->checkPermission('edit-tags');

        $descendantIds = $this->getDescendantIds($tag);

        $request->validate([
            'name' => 'required|string|max:255|unique:tags,name,' . $tag->id,
            'slug' => 'nullable|string|max:255|unique:tags,slug,' . $tag->id,
            'parent_id' => [
                'nullable',
                'integer',
                'exists:tags,id',
                Rule::notIn(array_merge([$tag->id], $descendantIds)),
            ],
            'order' => 'nullable|integer',
        ]);

        $slug = $request->slug ?: Str::slug($request->name);
        if ($tag->slug !== $slug && Tag::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . $tag->id; // Or some other unique suffix logic
        }

        $tag->update([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->filled('parent_id') ? $request->parent_id : null,
            'order' => $request->order ?? $tag->order,
            'updated_by' => Auth::id(),
        ]);

        return redirect()->route('admin.tags.index')->with('success', 'Tag updated successfully.');
    }

    public function destroy(Tag $tag)
    {
        $this->checkPermission('delete-tags');

        $tag->delete(); // Children deletion might need to be handled based on DB constraints or manually
        return redirect()->route('admin.tags.index')->with('success', 'Tag deleted successfully.');
    }

    /**
     * Get all descendant IDs of a tag.
     * @param Tag $tag
     * @return array
     */
    protected function getDescendantIds(Tag $tag): array
    {
        $ids = [];
        // Now uses the defined 'children' relationship
        foreach ($tag->children()->with('children')->get() as $child) {
            $ids[] = $child->id;
            if ($child->children->isNotEmpty()) {
                $ids = array_merge($ids, $this->getDescendantIds($child));
            }
        }
        return $ids;
    }
}
