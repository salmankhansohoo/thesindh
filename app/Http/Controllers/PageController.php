<?php

namespace App\Http\Controllers;

use App\Models\Page;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use App\Traits\HasPermissionChecking; // Import the trait
use App\Models\GlobalSetting;

class PageController extends Controller
{
    use HasPermissionChecking; // Use the trait

    protected string $permissionResourceName = 'pages'; // Define the resource name

    public function __construct()
    {
        // Middleware resource.permission:pages is removed
    }

    public function index(Request $request)
    {
        $this->checkPermission('view-pages');
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $tab = $request->get('tab', 'all');

        $query = Page::with('user');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($tab === 'published') {
            $query->where('status', 'published');
        } elseif ($tab === 'draft') {
            $query->where('status', 'draft');
        } elseif ($tab === 'trash') {
            $query->onlyTrashed();
        } elseif ($tab === 'all') {
            $query->withoutTrashed();
        }

        $pages = $query->orderByDesc('created_at')->paginate($perPage);
        $pages->withQueryString();

        $tabCounts = [
            'all' => Page::withoutTrashed()->count(),
            'published' => Page::where('status', 'published')->withoutTrashed()->count(),
            'draft' => Page::where('status', 'draft')->withoutTrashed()->count(),
            'trash' => Page::onlyTrashed()->count(),
        ];

        return Inertia::render('Admin/Pages/Index', [
            'pages' => $pages->toArray(),
            'tabCounts' => $tabCounts,
            'filters' => ['search' => $search, 'tab' => $tab, 'per_page' => $perPage],
            'pageBuilderEnabledPages' => (bool) GlobalSetting::getSetting('pagebuilder_enabled_pages', false),
        ]);
    }

    public function create()
    {
        $this->checkPermission('create-pages');
        return Inertia::render('Admin/Pages/Create');
    }

    public function store(Request $request)
    {
        $this->checkPermission('create-pages');
        $validatedData = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:pages,slug',
            'status' => 'required|in:draft,published,archived',
        ]);

        if (empty($validatedData['slug'])) {
            $validatedData['slug'] = Str::slug($validatedData['title']);
            $originalSlug = $validatedData['slug'];
            $count = 1;
            while (Page::where('slug', $validatedData['slug'])->exists()) {
                $validatedData['slug'] = $originalSlug . '-' . $count++;
            }
        }

        $pagePayload = [
            'title' => $validatedData['title'],
            'slug' => $validatedData['slug'],
            'user_id' => Auth::id(),
            'status' => $validatedData['status'],
            'created_by' => Auth::id(),
        ];

        // Set publishing information if status is published
        if ($validatedData['status'] === 'published') {
            $pagePayload['published_at'] = now();
            $pagePayload['published_by'] = Auth::id();
        }

        $page = DB::transaction(function () use ($request, $validatedData, $pagePayload) {
            $page = Page::create($pagePayload);
            return $page;
        });

        return redirect()->route('admin.pages.index')->with('success', 'Page created successfully.');
    }

    public function show(Page $page)
    {
        $this->checkPermission('view-pages');
        $page->load(['user']);
        return Inertia::render('Admin/Pages/Show', [
            'page' => $page,
        ]);
    }

    public function edit($id)
    {
        $this->checkPermission('edit-pages');
        $page = Page::findOrFail($id);
        return Inertia::render('Admin/Pages/Edit', [
            'page' => $page,
        ]);
    }

    public function update(Request $request, $id)
    {
        $this->checkPermission('edit-pages');
        $page = Page::findOrFail($id);
        $validatedData = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:pages,slug,' . $page->id,
            'status' => 'required|in:draft,published,archived',
        ]);

        if (empty($validatedData['slug']) && $validatedData['title'] !== $page->title) {
            $validatedData['slug'] = Str::slug($validatedData['title']);
            $originalSlug = $validatedData['slug'];
            $count = 1;
            while (Page::where('slug', $validatedData['slug'])->where('id', '!=', $page->id)->exists()) {
                $validatedData['slug'] = $originalSlug . '-' . $count++;
            }
        } elseif (empty($validatedData['slug'])) {
            unset($validatedData['slug']);
        }

        $pagePayload = [
            'title' => $validatedData['title'],
            'slug' => $validatedData['slug'] ?? $page->slug,
            'status' => $validatedData['status'],
            'updated_by' => Auth::id(),
        ];

        // Handle publishing logic
        if ($validatedData['status'] === 'published' && $page->status !== 'published') {
            // Page is being published for the first time or re-published
            $pagePayload['published_at'] = now();
            $pagePayload['published_by'] = Auth::id();
        } elseif ($validatedData['status'] !== 'published' && $page->status === 'published') {
            // Page is being unpublished
            $pagePayload['published_at'] = null;
            $pagePayload['published_by'] = null;
        }

        DB::transaction(function () use ($request, $page, $validatedData, $pagePayload) {
            $page->update($pagePayload);
        });

        return redirect()->route('admin.pages.index')->with('success', 'Page updated successfully.');
    }

    public function destroy($id, Request $request)
    {
        $this->checkPermission('delete-pages');
        $tab = $request->get('tab', 'all');
        // Fetch the page, including soft-deleted ones
        $page = Page::findOrFail($id);

        // Perform soft delete if not already deleted
        if (! $page->trashed()) {
            $page->delete();
        }
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page moved to trash successfully.');
    }

    public function forceDelete($id, Request $request)
    {
        $this->checkPermission('delete-pages');
        $tab = $request->get('tab', 'all');
        $page = Page::withTrashed()->findOrFail($id);
        $page->forceDelete();
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page permanently deleted.');
    }

    public function restore($id, Request $request)
    {
        $this->checkPermission('edit-pages');
        $tab = $request->get('tab', 'all');
        $page = Page::withTrashed()->findOrFail($id);
        $page->restore();
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page restored successfully.');
    }

    public function draft($id, Request $request)
    {
        $this->checkPermission('edit-pages');
        $tab = $request->get('tab', 'all');
        $page = Page::withTrashed()->findOrFail($id);
        if ($page->trashed()) {
            $page->restore();
        }
        $page->update([
            'status' => 'draft',
            'published_at' => null,
            'published_by' => null,
        ]);
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page published successfully.');
    }

    public function publish($id, Request $request)
    {
        $this->checkPermission('edit-pages');
        $tab = $request->get('tab', 'all');
        $page = Page::withTrashed()->findOrFail($id);
        if ($page->trashed()) {
            $page->restore();
        }
        $page->update([
            'status' => 'published',
            'published_at' => now(),
            'published_by' => Auth::id(),
        ]);
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page published successfully.');
    }

    public function trash()
    {
        $this->checkPermission('view-pages');

        return Inertia::render('Admin/Pages/Trash', [
            'pages' => Page::onlyTrashed()->with('user', 'createdBy', 'updatedBy')->latest()->get(),
        ]);
    }

    public function bulkAction(Request $request)
    {
        $this->checkPermission('edit-pages');
        $action = $request->input('action');
        $ids = $request->input('ids', []);
        $tab = $request->input('tab', 'all');

        if (!is_array($ids) || empty($ids)) {
            return back()->withErrors(['error' => 'No pages selected.']);
        }

        try {
            foreach ($ids as $id) {
                $page = Page::withTrashed()->find($id);
                if (!$page) continue;

                if ($action === 'delete') {
                    if (!$page->trashed()) $page->delete();
                } elseif ($action === 'restore') {
                    if ($page->trashed()) $page->restore();
                } elseif ($action === 'draft') {
                    $page->update([
                        'status' => 'draft',
                        'published_at' => null,
                        'published_by' => null,
                    ]);
                } elseif ($action === 'delete_permanently') {
                    $page->forceDelete();
                } elseif ($action === 'publish') {
                    $page->update([
                        'status' => 'published',
                        'published_at' => now(),
                        'published_by' => Auth::id(),
                    ]);
                }
            }
            return redirect()->route('admin.pages.index', ['tab' => $tab])
                ->with('success', 'Bulk action completed.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Bulk action failed: ' . $e->getMessage()]);
        }
    }

    /**
     * Update only the status of a page (publish, draft, trash).
     */
    public function updateStatus(Request $request, Page $page)
    {
        $this->checkPermission('edit-pages');
        $validated = $request->validate([
            'status' => 'required|in:draft,published,trash',
        ]);
        $status = $validated['status'];
        $payload = ['status' => $status];

        if ($status === 'published') {
            $payload['published_at'] = now();
            $payload['published_by'] = Auth::id();
            $page->update($payload);
        } elseif ($status === 'draft') {
            $payload['published_at'] = null;
            $payload['published_by'] = null;
            $page->update($payload);
        } elseif ($status === 'trash') {
            $payload['published_at'] = null;
            $payload['published_by'] = null;
            $page->update($payload);
            $page->delete(); // soft delete
        }

        // Optionally, preserve tab in redirect
        $tab = $request->get('tab', 'all');
        return redirect()->route('admin.pages.index', ['tab' => $tab])->with('success', 'Page status updated.');
    }

    /**
     * Duplicate a page.
     */
    public function duplicate($id, Request $request)
    {
        $this->checkPermission('create-pages');
        $originalPage = Page::findOrFail($id);
        
        $duplicatePage = $originalPage->replicate();
        $duplicatePage->title = $originalPage->title . ' (Copy)';
        $duplicatePage->slug = $originalPage->slug . '-copy';
        $duplicatePage->status = 'draft';
        $duplicatePage->user_id = Auth::id();
        $duplicatePage->created_by = Auth::id();
        $duplicatePage->published_at = null;
        $duplicatePage->published_by = null;
        
        // Ensure unique slug
        $originalSlug = $duplicatePage->slug;
        $count = 1;
        while (Page::where('slug', $duplicatePage->slug)->exists()) {
            $duplicatePage->slug = $originalSlug . '-' . $count++;
        }
        
        $duplicatePage->save();
        
        return redirect()->route('admin.pages.index')->with('success', 'Page duplicated successfully.');
    }

    public function savePageBuilder(Request $request, $id)
    {
        $this->checkPermission('edit-pages');
        $page = Page::findOrFail($id);
        
        $validatedData = $request->validate([
            'elements' => 'required|string', // JSON string
            'content_type' => 'required|string',
            'content_id' => 'required|integer'
        ]);

        try {
            $elements = json_decode($validatedData['elements'], true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new \Exception('Invalid JSON data');
            }

            // Save to PageBuilderData table
            $pageBuilderData = \App\PageBuilder\Models\PageBuilderData::updateOrCreate(
                [
                    'content_type' => $validatedData['content_type'],
                    'content_id' => $validatedData['content_id']
                ],
                [
                    'model_type' => Page::class,
                    'model_id' => $page->id,
                    'title' => $page->title,
                    'slug' => $page->slug,
                    'content' => $elements,
                    'settings' => [],
                    'status' => 'draft',
                    'created_by' => Auth::id(),
                    'updated_by' => Auth::id(),
                ]
            );

            return response()->json([
                'success' => true,
                'message' => 'Page builder data saved successfully',
                'data' => $pageBuilderData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error saving page builder data: ' . $e->getMessage()
            ], 500);
        }
    }
}
