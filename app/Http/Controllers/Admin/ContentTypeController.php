<?php

namespace App\Http\Controllers\Admin;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Pagination\LengthAwarePaginator;

class ContentTypeController extends Controller
{
    /**
     * Display a listing of content types.
     */
    public function index(Request $request): Response
    {
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $tab = $request->get('tab', 'all');

        $query = ContentType::with(['createdBy', 'updatedBy']);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('api_id', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($tab === 'published') {
            $query->where('status', 'published')->withoutTrashed();
        } elseif ($tab === 'draft') {
            $query->where('status', 'draft')->withoutTrashed();
        } elseif ($tab === 'trash') {
            $query->where('status', 'trash')->onlyTrashed();
        } elseif ($tab === 'all') {
            $query->where('status', '!=', 'trash')->withoutTrashed();
        }

        $paginator = $query->orderBy('order')->orderBy('name')->paginate($perPage);

        // Manually load entry counts since withCount doesn't work with dynamic tables
        $transformedItems = $paginator->getCollection()->transform(function ($contentType) {
            try {
                if (Schema::hasTable($contentType->table_name)) {
                    $contentType->entries_count = DB::table($contentType->table_name)->count();
                } else {
                    $contentType->entries_count = 0;
                }
            } catch (\Exception $e) {
                // In case of any DB error, default to 0
                $contentType->entries_count = 0;
                // Optionally log the error
                // Log::error("Could not get entry count for content type {$contentType->id}: " . $e->getMessage());
            }
            
            // Ensure order, show_in_content_manager, and icon are included
            $contentType->order = $contentType->order ?? 0;
            $contentType->show_in_content_manager = $contentType->show_in_content_manager ?? true;
            $contentType->icon = $contentType->icon ?? null;
            
            return $contentType;
        });

        $contentTypes = new LengthAwarePaginator(
            $transformedItems,
            $paginator->total(),
            $paginator->perPage(),
            $paginator->currentPage(),
            ['path' => $request->url()]
        );
        
        $contentTypes->withQueryString();

        $tabCounts = [
            'all' => ContentType::where('status', '!=', 'trash')->withoutTrashed()->count(),
            'published' => ContentType::where('status', 'published')->withoutTrashed()->count(),
            'draft' => ContentType::where('status', 'draft')->withoutTrashed()->count(),
            'trash' => ContentType::where('status', 'trash')->onlyTrashed()->count(),
            'in_content_manager' => ContentType::where('show_in_content_manager', true)->where('status', '!=', 'trash')->withoutTrashed()->count(),
            'outside_content_manager' => ContentType::where('show_in_content_manager', false)->where('status', '!=', 'trash')->withoutTrashed()->count(),
        ];

        return Inertia::render('Admin/ContentTypes/Index', [
            'contentTypes' => $contentTypes->toArray(),
            'tabCounts' => $tabCounts,
            'filters' => ['search' => $search, 'tab' => $tab, 'per_page' => $perPage],
        ]);
    }

    /**
     * Show the form for creating a new content type.
     */
    public function create(): Response
    {
        $fieldTypes = ContentTypeField::getAvailableTypes();
        $defaultCategorySettings = [
            'allow_multiple' => true,
            'required' => false,
            'hierarchical' => true,
            'shared_categories' => true,
        ];
        $defaultTagSettings = [
            'allow_multiple' => true,
            'required' => false,
            'auto_create' => true,
            'shared_tags' => true,
        ];
        return Inertia::render('Admin/ContentTypes/Create', [
            'fieldTypes' => $fieldTypes,
            'defaultCategorySettings' => $defaultCategorySettings,
            'defaultTagSettings' => $defaultTagSettings,
        ]);
    }

    /**
     * Store a newly created content type.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'api_id' => 'required|string|max:255|regex:/^[a-z][a-z0-9_]*$/|unique:content_types,api_id',
            'singular_name' => 'required|string|max:255',
            'plural_name' => 'required|string|max:255',
            'kind' => 'required|in:collection,single',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:255',
            'is_translatable' => 'boolean',
            'order' => 'nullable|integer|min:0',
            'show_in_content_manager' => 'boolean',
            'fields' => 'required|array|min:1',
            'fields.*.name' => 'required|string|max:255',
            'fields.*.api_id' => 'required|string|max:255|regex:/^[a-z][a-z0-9_]*$/',
            'fields.*.type' => 'required|string',
            'fields.*.is_required' => 'boolean',
            'fields.*.is_unique' => 'boolean',
            'fields.*.is_translatable' => 'boolean',
            'fields.*.options' => 'nullable|array',
            'fields.*.validations' => 'nullable|array',
            // New fields for categories/tags
            'supports_categories' => 'boolean',
            'supports_tags' => 'boolean',
            'category_settings' => 'nullable|array',
            'tag_settings' => 'nullable|array',
            'related_content_types' => 'nullable|array',
            'filter_settings' => 'nullable|array',
            'collection_settings' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();

        try {
            $contentType = null;
            DB::transaction(function () use ($data, &$contentType) {
                // Prepare fields data for JSON column
                $fieldsData = [];
                if (isset($data['fields']) && is_array($data['fields'])) {
                    foreach ($data['fields'] as $index => $fieldData) {
                        $fieldsData[] = [
                            'name' => $fieldData['name'],
                            'api_id' => $fieldData['api_id'],
                            'type' => $fieldData['type'],
                            'options' => $fieldData['options'] ?? [],
                            'validations' => $fieldData['validations'] ?? [],
                            'order' => $index,
                            'is_required' => $fieldData['is_required'] ?? false,
                            'is_unique' => $fieldData['is_unique'] ?? false,
                            'is_translatable' => $fieldData['is_translatable'] ?? false,
                        ];
                    }
                }

                // Create the content type
                $contentType = ContentType::create([
                    'name' => $data['name'],
                    'api_id' => $data['api_id'],
                    'singular_name' => $data['singular_name'],
                    'plural_name' => $data['plural_name'],
                    'kind' => $data['kind'],
                    'description' => $data['description'] ?? '',
                    'icon' => $data['icon'] ?? null,
                    'fields' => $fieldsData, // Set the fields JSON column
                    'table_name' => 'content_' . $data['api_id'], // Explicitly set table name
                    'is_translatable' => $data['is_translatable'] ?? false,
                    'frontend_slug' => $data['frontend_slug'] ?? null,
                    'url_pattern' => $data['url_pattern'] ?? null,
                    'is_frontend_enabled' => $data['is_frontend_enabled'] ?? false,
                    'is_published' => true,
                    'created_by' => Auth::id(),
                    'updated_by' => Auth::id(),
                    'order' => $data['order'] ?? 0,
                    'show_in_content_manager' => $data['show_in_content_manager'] ?? true,
                    // New fields for categories/tags
                    'supports_categories' => $data['supports_categories'] ?? false,
                    'supports_tags' => $data['supports_tags'] ?? false,
                    'category_settings' => $data['category_settings'] ?? [],
                    'tag_settings' => $data['tag_settings'] ?? [],
                    'related_content_types' => $data['related_content_types'] ?? [],
                    'filter_settings' => $data['filter_settings'] ?? [],
                    'collection_settings' => $data['collection_settings'] ?? [],
                ]);

                // Create the fields in separate table for relationships
                if (isset($data['fields']) && is_array($data['fields'])) {
                    foreach ($data['fields'] as $index => $fieldData) {
                        ContentTypeField::create([
                            'content_type_id' => $contentType->id,
                            'name' => $fieldData['name'],
                            'api_id' => $fieldData['api_id'],
                            'type' => $fieldData['type'],
                            'options' => $fieldData['options'] ?? [],
                            'validations' => $fieldData['validations'] ?? [],
                            'order' => $index,
                            'is_required' => $fieldData['is_required'] ?? false,
                            'is_unique' => $fieldData['is_unique'] ?? false,
                            'is_translatable' => $fieldData['is_translatable'] ?? false,
                        ]);
                    }
                }
            });

            // Create the dynamic table OUTSIDE the transaction
            if ($contentType) {
                $contentType->createDynamicTable();
            }

            return redirect()->route('admin.content-types.index')
                ->with('success', 'Content type created successfully!');

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to create content type: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Display the specified content type.
     */
    public function show(ContentType $contentType): Response
    {
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }, 'createdBy', 'updatedBy']);

        return Inertia::render('Admin/ContentTypes/Show', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'table_name' => $contentType->table_name,
                'description' => $contentType->description,
                'icon' => $contentType->icon,
                'is_translatable' => $contentType->is_translatable,
                'is_published' => $contentType->is_published,
                'created_at' => $contentType->created_at,
                'created_by' => $contentType->createdBy?->name,
                'updated_at' => $contentType->updated_at,
                'updated_by' => $contentType->updatedBy?->name,
                'fields' => $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => $field->id,
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'type_info' => $field->getTypeInfo(),
                        'options' => $field->options,
                        'validations' => $field->validations,
                        'order' => $field->order,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                    ];
                }),
            ],
        ]);
    }

    /**
     * Show the form for editing the specified content type.
     */
    public function edit(ContentType $contentType): Response
    {
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        $fieldTypes = ContentTypeField::getAvailableTypes();
        $defaultCategorySettings = [
            'allow_multiple' => true,
            'required' => false,
            'hierarchical' => true,
            'shared_categories' => true,
        ];
        $defaultTagSettings = [
            'allow_multiple' => true,
            'required' => false,
            'auto_create' => true,
            'shared_tags' => true,
        ];

        return Inertia::render('Admin/ContentTypes/Edit', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'description' => $contentType->description,
                'icon' => $contentType->icon,
                'is_translatable' => $contentType->is_translatable,
                'order' => $contentType->order ?? 0,
                'show_in_content_manager' => $contentType->show_in_content_manager ?? true,
                'fields' => $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => $field->id,
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'options' => $field->options,
                        'validations' => $field->validations,
                        'order' => $field->order,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                    ];
                }),
                // New fields for categories/tags
                'supports_categories' => $contentType->supports_categories,
                'supports_tags' => $contentType->supports_tags,
                'category_settings' => $contentType->category_settings ?? $defaultCategorySettings,
                'tag_settings' => $contentType->tag_settings ?? $defaultTagSettings,
                'related_content_types' => $contentType->related_content_types ?? [],
                'filter_settings' => $contentType->filter_settings ?? [],
                'collection_settings' => $contentType->collection_settings ?? [],
            ],
            'fieldTypes' => $fieldTypes,
            'defaultCategorySettings' => $defaultCategorySettings,
            'defaultTagSettings' => $defaultTagSettings,
        ]);
    }

    /**
     * Update the specified content type.
     */
    public function update(Request $request, ContentType $contentType)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'singular_name' => 'required|string|max:255',
            'plural_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:255',
            'is_translatable' => 'boolean',
            'order' => 'nullable|integer|min:0',
            'show_in_content_manager' => 'boolean',
            'fields' => 'required|array|min:1',
            'fields.*.name' => 'required|string|max:255',
            'fields.*.api_id' => 'required|string|max:255|regex:/^[a-z][a-z0-9_]*$/',
            'fields.*.type' => 'required|string',
            'fields.*.is_required' => 'boolean',
            'fields.*.is_unique' => 'boolean',
            'fields.*.is_translatable' => 'boolean',
            'fields.*.options' => 'nullable|array',
            'fields.*.validations' => 'nullable|array',
            // New fields for categories/tags
            'supports_categories' => 'boolean',
            'supports_tags' => 'boolean',
            'category_settings' => 'nullable|array',
            'tag_settings' => 'nullable|array',
            'related_content_types' => 'nullable|array',
            'filter_settings' => 'nullable|array',
            'collection_settings' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();

        try {
            DB::transaction(function () use ($data, $contentType) {
                // Prepare fields data for JSON column
                $fieldsData = [];
                foreach ($data['fields'] as $index => $fieldData) {
                    $fieldsData[] = [
                        'name' => $fieldData['name'],
                        'api_id' => $fieldData['api_id'],
                        'type' => $fieldData['type'],
                        'options' => $fieldData['options'] ?? [],
                        'validations' => $fieldData['validations'] ?? [],
                        'order' => $index,
                        'is_required' => $fieldData['is_required'] ?? false,
                        'is_unique' => $fieldData['is_unique'] ?? false,
                        'is_translatable' => $fieldData['is_translatable'] ?? false,
                    ];
                }

                // Update the content type
                $contentType->update([
                    'name' => $data['name'],
                    'singular_name' => $data['singular_name'],
                    'plural_name' => $data['plural_name'],
                    'description' => $data['description'] ?? '',
                    'icon' => $data['icon'] ?? null,
                    'fields' => $fieldsData, // Update the fields JSON column
                    'is_translatable' => $data['is_translatable'] ?? false,
                    'order' => $data['order'] ?? 0,
                    'show_in_content_manager' => $data['show_in_content_manager'] ?? true,
                    'updated_by' => Auth::id(),
                    // New fields for categories/tags
                    'supports_categories' => $data['supports_categories'] ?? false,
                    'supports_tags' => $data['supports_tags'] ?? false,
                    'category_settings' => $data['category_settings'] ?? [],
                    'tag_settings' => $data['tag_settings'] ?? [],
                    'related_content_types' => $data['related_content_types'] ?? [],
                    'filter_settings' => $data['filter_settings'] ?? [],
                    'collection_settings' => $data['collection_settings'] ?? [],
                ]);

                // Delete existing fields
                $contentType->contentTypeFields()->delete();

                // Create new fields
                foreach ($data['fields'] as $index => $fieldData) {
                    ContentTypeField::create([
                        'content_type_id' => $contentType->id,
                        'name' => $fieldData['name'],
                        'api_id' => $fieldData['api_id'],
                        'type' => $fieldData['type'],
                        'options' => $fieldData['options'] ?? [],
                        'validations' => $fieldData['validations'] ?? [],
                        'order' => $index,
                        'is_required' => $fieldData['is_required'] ?? false,
                        'is_unique' => $fieldData['is_unique'] ?? false,
                        'is_translatable' => $fieldData['is_translatable'] ?? false,
                    ]);
                }
            });

            // Update the dynamic table OUTSIDE the transaction
            $contentType->updateDynamicTable();

            return redirect()->route('admin.content-types.show', $contentType)
                ->with('success', 'Content type updated successfully!');

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to update content type: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Remove the specified content type.
     */
    public function destroy(ContentType $contentType)
    {
        if ($contentType->trashed()) {
            $contentType->forceDelete();
            return redirect()->route('admin.content-types.index')->with('success', 'Content type permanently deleted.');
        }

        $contentType->update([
            'status' => 'trash',
            'deleted_at' => now(),
            'published_by' => null,
            'updated_by' => Auth::id(),
        ]);
        $contentType->delete();

        return redirect()->route('admin.content-types.index')->with('success', 'Content type moved to trash.');
    }

    /**
     * Toggle the published status of a content type.
     */
    public function togglePublished(ContentType $contentType)
    {
        $contentType->update([
            'is_published' => !$contentType->is_published,
            'updated_by' => Auth::id(),
        ]);

        $status = $contentType->is_published ? 'published' : 'unpublished';

        return back()->with('success', "Content type {$status} successfully!");
    }

    /**
     * Get all content types for API usage.
     */
    public function apiIndex()
    {
        $contentTypes = ContentType::where('status', 'published')
            ->with(['contentTypeFields' => function ($query) {
                $query->orderBy('order');
            }])
            ->get()
            ->map(function ($contentType) {
                return [
                    'id' => $contentType->id,
                    'name' => $contentType->name,
                    'api_id' => $contentType->api_id,
                    'singular_name' => $contentType->singular_name,
                    'plural_name' => $contentType->plural_name,
                    'kind' => $contentType->kind,
                    'is_translatable' => $contentType->is_translatable,
                    'fields' => $contentType->contentTypeFields,
                ];
            });

        return response()->json($contentTypes);
    }

    /**
     * Get content types for navigation (sidebar).
     */
    public function navigation()
    {
        $contentTypes = ContentType::where('status', 'published')
            ->orderBy('order')
            ->orderBy('name')
            ->get()
            ->map(function ($contentType) {
                return [
                    'id' => $contentType->id,
                    'name' => $contentType->name,
                    'api_id' => $contentType->api_id,
                    'singular_name' => $contentType->singular_name,
                    'plural_name' => $contentType->plural_name,
                    'kind' => $contentType->kind,
                    'icon' => $contentType->icon,
                    'order' => $contentType->order,
                    'show_in_content_manager' => $contentType->show_in_content_manager,
                    'is_api_enabled' => $contentType->is_api_enabled ?? false,
                ];
            });

        return response()->json([
            'data' => $contentTypes,
        ]);
    }

    /**
     * Restore a trashed content type.
     */
    public function restore($id)
    {
        $contentType = ContentType::withTrashed()->findOrFail($id);
        $contentType->restore();
        return redirect()->back()->with('success', 'Content type restored successfully.');
    }

    /**
     * Bulk actions for content types.
     */
    public function bulkAction(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:content_types,id',
            'action' => 'required|string|in:delete,restore,delete_permanently,show_in_content_manager,hide_from_content_manager,duplicate',
        ]);

        $ids = $request->input('ids');
        $action = $request->input('action');

        switch ($action) {
            case 'delete':
                // Set status to 'trash' and deleted_at for all selected
                ContentType::whereIn('id', $ids)->update([
                    'status' => 'trash',
                    'deleted_at' => now(),
                    'published_by' => null,
                    'updated_by' => Auth::id(),
                ]);
                ContentType::whereIn('id', $ids)->delete();
                $message = 'Content types moved to trash.';
                break;
            
            case 'restore':
                ContentType::withTrashed()->whereIn('id', $ids)->restore();
                ContentType::whereIn('id', $ids)->update([
                    'status' => 'draft',
                    'deleted_at' => null,
                    'updated_by' => Auth::id(),
                ]);
                $message = 'Content types restored.';
                break;
            
            case 'delete_permanently':
                $contentTypes = ContentType::whereIn('id', $ids)->onlyTrashed()->get();
                foreach($contentTypes as $contentType) {
                    $contentType->forceDelete();
                }
                $message = 'Content types permanently deleted.';
                break;

            case 'show_in_content_manager':
                // Move content types to Content Manager and place at the end
                $contentTypes = ContentType::whereIn('id', $ids)->get();
                foreach ($contentTypes as $contentType) {
                    if (!$contentType->show_in_content_manager) {
                        // Find the highest order in the Content Manager group
                        $maxOrder = ContentType::where('status', $contentType->status)
                            ->where('show_in_content_manager', true)
                            ->max('order') ?? 0;
                        
                        $contentType->update([
                            'show_in_content_manager' => true,
                            'order' => $maxOrder + 1,
                            'updated_by' => Auth::id(),
                        ]);
                    }
                }
                $message = 'Content types moved to Content Manager.';
                break;

            case 'hide_from_content_manager':
                // Move content types outside Content Manager and place at the end
                $contentTypes = ContentType::whereIn('id', $ids)->get();
                foreach ($contentTypes as $contentType) {
                    if ($contentType->show_in_content_manager) {
                        // Find the highest order in the outside Content Manager group
                        $maxOrder = ContentType::where('status', $contentType->status)
                            ->where('show_in_content_manager', false)
                            ->max('order') ?? 0;
                        
                        $contentType->update([
                            'show_in_content_manager' => false,
                            'order' => $maxOrder + 1,
                            'updated_by' => Auth::id(),
                        ]);
                    }
                }
                $message = 'Content types moved outside Content Manager.';
                break;

            case 'duplicate':
                foreach ($ids as $id) {
                    $original = ContentType::with('contentTypeFields')->find($id);
                    if ($original) {
                        $baseName = $original->name . ' Copy';
                        $baseApiId = $original->api_id . '_copy';
                        $apiId = $baseApiId;
                        $count = 1;
                        while (ContentType::where('api_id', $apiId)->exists()) {
                            $apiId = $baseApiId . '_' . $count++;
                        }
                        $contentType = ContentType::create([
                            'name' => $baseName,
                            'api_id' => $apiId,
                            'singular_name' => $original->singular_name . ' Copy',
                            'plural_name' => $original->plural_name . ' Copy',
                            'kind' => $original->kind,
                            'description' => $original->description,
                            'icon' => $original->icon,
                            'fields' => $original->fields,
                            'table_name' => 'content_' + $apiId,
                            'is_translatable' => $original->is_translatable,
                            'frontend_slug' => $original->frontend_slug,
                            'url_pattern' => $original->url_pattern,
                            'is_frontend_enabled' => $original->is_frontend_enabled,
                            'is_published' => false,
                            'created_by' => Auth::id(),
                            'updated_by' => Auth::id(),
                            'order' => $original->order,
                            'show_in_content_manager' => $original->show_in_content_manager,
                        ]);
                        foreach ($original->contentTypeFields as $field) {
                            $fieldCopy = $field->replicate();
                            $fieldCopy->content_type_id = $contentType->id;
                            $fieldCopy->save();
                        }
                    }
                }
                $message = 'Content types duplicated.';
                break;

            default:
                return back()->with('error', 'Invalid action.');
        }

        return back()->with('success', $message);
    }

    /**
     * Update the status of a content type and update date columns accordingly.
     */
    public function updateStatus(Request $request, ContentType $contentType)
    {
        $request->validate([
            'status' => 'required|in:draft,published,trash,archived',
        ]);
        $status = $request->input('status');
        $now = now();

        $update = ['status' => $status, 'updated_by' => Auth::id()];

        if ($status === 'published') {
            $update['published_at'] = $contentType->published_at ?? $now;
            $update['published_by'] = $contentType->published_by ?? Auth::id();
            $update['deleted_at'] = null;
        } elseif ($status === 'draft') {
            $update['published_at'] = null;
            $update['published_by'] = null;
            $update['deleted_at'] = null;
        } elseif ($status === 'trash') {
            $update['deleted_at'] = $now;
            $update['published_by'] = null;
        } else { // archived or other
            $update['deleted_at'] = null;
            $update['published_by'] = null;
        }

        $contentType->update($update);

        return back()->with('success', 'Status updated!');
    }

    /**
     * Restore a trashed content type by ID (for soft deleted records).
     */
    public function restoreById($id)
    {
        $contentType = ContentType::withTrashed()->findOrFail($id);
        $contentType->restore();
        $contentType->update([
            'status' => 'draft',
            'deleted_at' => null,
            'updated_by' => \Auth::id(),
        ]);
        return redirect()->back()->with('success', 'Content type restored successfully.');
    }

    /**
     * Permanently delete a content type by ID (including soft deleted).
     */
    public function forceDeleteById($id)
    {
        $contentType = ContentType::withTrashed()->findOrFail($id);
        $contentType->forceDelete();
        return redirect()->route('admin.content-types.index')->with('success', 'Content type permanently deleted.');
    }

    /**
     * Update the order of a content type.
     */
    public function updateOrder(Request $request, ContentType $contentType)
    {
        $request->validate([
            'direction' => 'required|in:up,down',
        ]);

        $direction = $request->input('direction');
        $currentOrder = $contentType->order ?? 0;
        $currentStatus = $contentType->status;
        $currentVisibility = $contentType->show_in_content_manager;

        if ($direction === 'up') {
            // Find the content type with the next lower order within the same status AND same visibility
            $previousContentType = ContentType::where('status', $currentStatus)
                ->where('show_in_content_manager', $currentVisibility)
                ->where('order', '<', $currentOrder)
                ->orderBy('order', 'desc')
                ->first();

            if ($previousContentType) {
                // Swap orders
                $previousOrder = $previousContentType->order;
                $previousContentType->update(['order' => $currentOrder]);
                $contentType->update(['order' => $previousOrder]);
            }
        } else {
            // Find the content type with the next higher order within the same status AND same visibility
            $nextContentType = ContentType::where('status', $currentStatus)
                ->where('show_in_content_manager', $currentVisibility)
                ->where('order', '>', $currentOrder)
                ->orderBy('order', 'asc')
                ->first();

            if ($nextContentType) {
                // Swap orders
                $nextOrder = $nextContentType->order;
                $nextContentType->update(['order' => $currentOrder]);
                $contentType->update(['order' => $nextOrder]);
            }
        }

        return back()->with('success', 'Content type order updated successfully!');
    }

    /**
     * Update the visibility of a content type.
     */
    public function updateVisibility(Request $request, ContentType $contentType)
    {
        $request->validate([
            'show_in_content_manager' => 'required|boolean',
        ]);

        $newVisibility = $request->boolean('show_in_content_manager');
        $currentStatus = $contentType->status;

        // If visibility is changing, assign the content type to the end of its new group
        if ($contentType->show_in_content_manager !== $newVisibility) {
            // Find the highest order in the target group
            $maxOrder = ContentType::where('status', $currentStatus)
                ->where('show_in_content_manager', $newVisibility)
                ->max('order') ?? 0;
            
            // Assign the new order (highest + 1)
            $newOrder = $maxOrder + 1;
            
            $contentType->update([
                'show_in_content_manager' => $newVisibility,
                'order' => $newOrder,
                'updated_by' => Auth::id(),
            ]);
        } else {
            // Just update the visibility if it's not changing
            $contentType->update([
                'show_in_content_manager' => $newVisibility,
                'updated_by' => Auth::id(),
            ]);
        }

        $status = $contentType->show_in_content_manager ? 'shown' : 'hidden';
        return back()->with('success', "Content type {$status} from Content Manager successfully!");
    }

    /**
     * Duplicate a content type and its fields.
     */
    public function duplicate($id, Request $request)
    {
        $original = ContentType::with('contentTypeFields')->findOrFail($id);
        $baseName = $original->name . ' Copy';
        $baseApiId = $original->api_id . '_copy';
        $apiId = $baseApiId;
        $count = 1;
        while (ContentType::where('api_id', $apiId)->exists()) {
            $apiId = $baseApiId . '_' . $count++;
        }
        $newContentType = DB::transaction(function () use ($original, $baseName, $apiId) {
            $contentType = ContentType::create([
                'name' => $baseName,
                'api_id' => $apiId,
                'singular_name' => $original->singular_name . ' Copy',
                'plural_name' => $original->plural_name . ' Copy',
                'kind' => $original->kind,
                'description' => $original->description,
                'icon' => $original->icon,
                'fields' => $original->fields,
                'table_name' => 'content_' . $apiId,
                'is_translatable' => $original->is_translatable,
                'frontend_slug' => $original->frontend_slug,
                'url_pattern' => $original->url_pattern,
                'is_frontend_enabled' => $original->is_frontend_enabled,
                'is_published' => false,
                'created_by' => Auth::id(),
                'updated_by' => Auth::id(),
                'order' => $original->order,
                'show_in_content_manager' => $original->show_in_content_manager,
            ]);
            // Duplicate fields
            foreach ($original->contentTypeFields as $field) {
                $fieldCopy = $field->replicate();
                $fieldCopy->content_type_id = $contentType->id;
                $fieldCopy->save();
            }
            return $contentType;
        });
        return redirect()->route('admin.content-types.index')->with('success', 'Content type duplicated successfully.');
    }
}
