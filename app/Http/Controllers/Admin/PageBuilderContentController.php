<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\Models\PageBuilderData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class PageBuilderContentController extends Controller
{
    /**
     * Page-builder layouts are edited by people who can publish (editors and above).
     */
    public function __construct()
    {
        $this->middleware('permission:publish-posts')->except(['index', 'show']);
    }

    /**
     * Display a listing of page builder content entries.
     */
    public function index(Request $request, ContentType $contentType): Response
    {
        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $page = $request->get('page', 1);

        // Get page builder entries for this content type
        $query = PageBuilderData::where('content_type', $contentType->api_id)
            ->with(['createdBy', 'updatedBy']);

        // Search logic
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                  ->orWhere('slug', 'LIKE', "%{$search}%")
                  ->orWhereJsonContains('content', $search);
            });
        }

        $tab = $request->get('tab', 'published');
        if ($tab === 'all') {
            $query->whereNull('deleted_at');
        } elseif ($tab === 'published') {
            $query->whereNull('deleted_at')->where('status', 'published');
        } elseif ($tab === 'draft') {
            $query->whereNull('deleted_at')->where('status', 'draft');
        } elseif ($tab === 'trash') {
            $query->whereNotNull('deleted_at');
        }

        $entries = $query->orderByDesc('created_at')->paginate($perPage, ['*'], 'page', $page);
        $entries->withQueryString();
        
        // Tab counts
        $allCount = PageBuilderData::where('content_type', $contentType->api_id)->whereNull('deleted_at')->count();
        $publishedCount = PageBuilderData::where('content_type', $contentType->api_id)->whereNull('deleted_at')->where('status', 'published')->count();
        $draftsCount = PageBuilderData::where('content_type', $contentType->api_id)->whereNull('deleted_at')->where('status', 'draft')->count();
        $trashCount = PageBuilderData::where('content_type', $contentType->api_id)->whereNotNull('deleted_at')->count();

        return Inertia::render('Admin/PageBuilderContent/Index', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
                'pagebuilder_enabled' => (bool) $contentType->pagebuilder_enabled,
            ],
            'fields' => $fields->map(function ($field) {
                return [
                    'id' => (string) $field->id,
                    'name' => $field->name,
                    'api_id' => $field->api_id,
                    'type' => $field->type,
                    'is_required' => $field->is_required,
                    'is_unique' => $field->is_unique,
                    'is_translatable' => $field->is_translatable,
                ];
            }),
            'entries' => $entries->getCollection()->map(function ($entry) {
                $data = $entry->toArray();
                // Add user names for display
                $data['created_by_name'] = $entry->createdBy?->name ?? 'Unknown';
                $data['updated_by_name'] = $entry->updatedBy?->name ?? 'Unknown';
                return $data;
            }),
            'pagination' => $entries->toArray(),
            'filters' => [
                'search' => $search,
                'tab' => $tab,
                'per_page' => $perPage,
            ],
            'tabCounts' => [
                'all' => $allCount,
                'active' => $publishedCount,
                'drafts' => $draftsCount,
                'trash' => $trashCount,
            ],
        ]);
    }

    /**
     * Show the form for creating a new entry.
     */
    public function create(ContentType $contentType): Response
    {
        $fields = $contentType->contentTypeFields()->with('contentType')->get();

        return Inertia::render('Admin/PageBuilderContent/Create', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
            ],
            'fields' => $fields->map(function ($field) {
                return [
                    'id' => (string) $field->id,
                    'name' => $field->name,
                    'api_id' => $field->api_id,
                    'type' => $field->type,
                    'options' => $field->options,
                    'validations' => $field->validations,
                    'is_required' => $field->is_required,
                    'is_unique' => $field->is_unique,
                    'is_translatable' => $field->is_translatable,
                    'validation_rules' => $field->getValidationRules(),
                ];
            }),
        ]);
    }

    /**
     * Store a newly created entry.
     */
    public function store(Request $request, ContentType $contentType)
    {
        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published'];
        
        // Build validation rules from fields
        foreach ($fields as $field) {
            $rules[$field->api_id] = $field->getValidationRules();
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        try {
            DB::beginTransaction();

            // Create the page builder entry
            $entry = PageBuilderData::create([
                'model_type' => 'App\\Models\\' . ucfirst($contentType->api_id),
                'model_id' => time(), // Generate a unique ID
                'content_type' => $contentType->api_id,
                'content_id' => time(), // Generate a unique ID
                'title' => $data['title'] ?? 'New ' . $contentType->singular_name,
                'slug' => $data['slug'] ?? \Str::slug($data['title'] ?? 'new-' . $contentType->singular_name),
                'content' => $data,
                'settings' => [],
                'status' => $status,
                'created_by' => Auth::id(),
                'updated_by' => Auth::id(),
            ]);

            DB::commit();

            return redirect()->route('admin.pagebuilder-content.index', $contentType)
                ->with('success', ucfirst($contentType->singular_name) . ' created successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => $this->failureMessage('Failed to create entry.', $e)
            ])->withInput();
        }
    }

    /**
     * Display the specified entry.
     */
    public function show(ContentType $contentType, $id): Response
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $fields = $contentType->contentTypeFields()->with('contentType')->get();

        return Inertia::render('Admin/PageBuilderContent/Show', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
            ],
            'fields' => $fields->map(function ($field) {
                return [
                    'id' => (string) $field->id,
                    'name' => $field->name,
                    'api_id' => $field->api_id,
                    'type' => $field->type,
                    'options' => $field->options,
                    'is_required' => $field->is_required,
                    'is_unique' => $field->is_unique,
                    'is_translatable' => $field->is_translatable,
                ];
            }),
            'entry' => $entry,
        ]);
    }

    /**
     * Show the form for editing the specified entry.
     */
    public function edit(ContentType $contentType, $id): Response
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $fields = $contentType->contentTypeFields()->with('contentType')->get();

        return Inertia::render('Admin/PageBuilderContent/Edit', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
            ],
            'fields' => $fields->map(function ($field) {
                return [
                    'id' => (string) $field->id,
                    'name' => $field->name,
                    'api_id' => $field->api_id,
                    'type' => $field->type,
                    'options' => $field->options,
                    'validations' => $field->validations,
                    'is_required' => $field->is_required,
                    'is_unique' => $field->is_unique,
                    'is_translatable' => $field->is_translatable,
                    'validation_rules' => $field->getValidationRules(),
                ];
            }),
            'entry' => $entry,
        ]);
    }

    /**
     * Update the specified entry.
     */
    public function update(Request $request, ContentType $contentType, $id)
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published'];
        
        // Build validation rules from fields
        foreach ($fields as $field) {
            $rules[$field->api_id] = $field->getValidationRules();
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        try {
            DB::beginTransaction();

            // Update the entry
            $entry->update([
                'title' => $data['title'] ?? $entry->title,
                'slug' => $data['slug'] ?? $entry->slug,
                'content' => $data,
                'status' => $status,
                'updated_by' => Auth::id(),
            ]);

            DB::commit();

            return redirect()->route('admin.pagebuilder-content.index', $contentType)
                ->with('success', ucfirst($contentType->singular_name) . ' updated successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => $this->failureMessage('Failed to update entry.', $e)
            ])->withInput();
        }
    }

    /**
     * Remove the specified entry from storage.
     */
    public function destroy(ContentType $contentType, $id)
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $entry->delete();

        return redirect()->route('admin.pagebuilder-content.index', $contentType)
            ->with('success', ucfirst($contentType->singular_name) . ' moved to trash successfully!');
    }

    /**
     * Restore the specified entry from trash.
     */
    public function restore(ContentType $contentType, $id, Request $request)
    {
        $entry = PageBuilderData::withTrashed()
            ->where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $entry->restore();

        return redirect()->route('admin.pagebuilder-content.index', $contentType, ['tab' => $request->get('tab', 'all')])
            ->with('success', ucfirst($contentType->singular_name) . ' restored successfully!');
    }

    /**
     * Toggle the published status of the specified entry.
     */
    public function togglePublished(ContentType $contentType, $id)
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $newStatus = $entry->status === 'published' ? 'draft' : 'published';
        
        $entry->update([
            'status' => $newStatus,
            'updated_by' => Auth::id(),
        ]);

        return back()->with('success', ucfirst($contentType->singular_name) . ' status updated to ' . $newStatus . '!');
    }

    /**
     * Perform bulk actions on entries.
     */
    public function bulkAction(Request $request, ContentType $contentType)
    {
        $action = $request->input('action');
        $entryIds = $request->input('entries', []);

        if (empty($entryIds)) {
            return back()->withErrors(['error' => 'No entries selected']);
        }

        $entries = PageBuilderData::where('content_type', $contentType->api_id)
            ->whereIn('content_id', $entryIds);

        switch ($action) {
            case 'delete':
                $entries->delete();
                $message = 'Entries moved to trash successfully!';
                break;
            case 'restore':
                PageBuilderData::withTrashed()
                    ->where('content_type', $contentType->api_id)
                    ->whereIn('content_id', $entryIds)
                    ->restore();
                $message = 'Entries restored successfully!';
                break;
            case 'publish':
                $entries->update(['status' => 'published', 'updated_by' => Auth::id()]);
                $message = 'Entries published successfully!';
                break;
            case 'draft':
                $entries->update(['status' => 'draft', 'updated_by' => Auth::id()]);
                $message = 'Entries moved to draft successfully!';
                break;
            case 'duplicate':
                foreach ($entries->get() as $entry) {
                    $newEntry = $entry->replicate();
                    $newEntry->content_id = time() + rand(1000, 9999);
                    $newEntry->title = $entry->title . ' (Copy)';
                    $newEntry->slug = $entry->slug . '-copy';
                    $newEntry->status = 'draft';
                    $newEntry->created_by = Auth::id();
                    $newEntry->updated_by = Auth::id();
                    $newEntry->save();
                }
                $message = 'Entries duplicated successfully!';
                break;
            default:
                return back()->withErrors(['error' => 'Invalid action']);
        }

        return back()->with('success', $message);
    }

    /**
     * Duplicate the specified entry.
     */
    public function duplicate(ContentType $contentType, $id)
    {
        $entry = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->firstOrFail();

        $newEntry = $entry->replicate();
        $newEntry->content_id = time() + rand(1000, 9999);
        $newEntry->title = $entry->title . ' (Copy)';
        $newEntry->slug = $entry->slug . '-copy';
        $newEntry->status = 'draft';
        $newEntry->created_by = Auth::id();
        $newEntry->updated_by = Auth::id();
        $newEntry->save();

        return redirect()->route('admin.pagebuilder-content.index', $contentType)
            ->with('success', ucfirst($contentType->singular_name) . ' duplicated successfully!');
    }
}
