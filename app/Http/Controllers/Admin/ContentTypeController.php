<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Services\ContentTypeImportExportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class ContentTypeController extends Controller
{
    /**
     * Display a listing of content types.
     */
    public function index(Request $request): Response
    {
        $search = $request->get('search', '');
        $api_id = $request->get('api_id', '');

        // Single query for all content types
        $query = ContentType::with(['createdBy', 'updatedBy'])
            ->whereNull('deleted_at');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('api_id', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $contentTypes = $query->orderBy('order')->orderBy('name')->get();

        $transformType = function ($contentType) {
            try {
                if (Schema::hasTable($contentType->table_name)) {
                    $contentType->entries_count = DB::table($contentType->table_name)->count();
                } else {
                    $contentType->entries_count = 0;
                }
            } catch (\Exception $e) {
                $contentType->entries_count = 0;
            }
            $contentType->order = $contentType->order ?? 0;
            $contentType->icon = $contentType->icon ?? null;

            return $contentType;
        };

        $contentTypes->transform($transformType);

        $tabCounts = [
            'all' => ContentType::whereNull('deleted_at')->count(),
            'published' => ContentType::whereNull('deleted_at')->where('is_published', true)->count(),
            'draft' => ContentType::whereNull('deleted_at')->where('is_published', false)->count(),
            'trash' => ContentType::whereNotNull('deleted_at')->count(),
        ];
        $fieldTypes = ContentTypeField::getAvailableTypes();

        return Inertia::render('Admin/ContentTypes/Index', [
            'contentTypes' => $contentTypes,
            'tabCounts' => $tabCounts,
            'filters' => ['search' => $search],
            'fieldTypes' => $fieldTypes,
            'selectedApiId' => $api_id,
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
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
            'fields' => 'nullable|array',
            'fields.*.name' => 'required_with:fields|string|max:255',
            'fields.*.api_id' => 'required_with:fields|string|max:255|regex:/^[a-z][a-z0-9_]*$/',
            'fields.*.type' => 'required_with:fields|string',
            'fields.*.is_required' => 'boolean',
            'fields.*.is_unique' => 'boolean',
            'fields.*.is_translatable' => 'boolean',
            'fields.*.options' => 'nullable|array',
            'fields.*.validations' => 'nullable|array',
            'container_settings' => 'nullable|array',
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

            // Create content type and fields in a transaction
            DB::transaction(function () use ($data, &$contentType) {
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
                $tableName = 'content_'.$data['api_id'];
                if ($data['kind'] === 'single') {
                    $tableName = 'content_single_'.$data['api_id'];
                }
                $contentType = ContentType::create([
                    'name' => $data['name'],
                    'api_id' => $data['api_id'],
                    'singular_name' => $data['singular_name'],
                    'plural_name' => $data['plural_name'],
                    'kind' => $data['kind'],
                    'description' => $data['description'] ?? '',
                    'icon' => $data['icon'] ?? null,
                    'fields' => $fieldsData,
                    'container_settings' => $data['container_settings'] ?? [],
                    'table_name' => $tableName,
                    'is_translatable' => $data['is_translatable'] ?? false,
                    'frontend_slug' => $data['frontend_slug'] ?? null,
                    'url_pattern' => $data['url_pattern'] ?? null,
                    'is_frontend_enabled' => $data['is_frontend_enabled'] ?? true,
                    'pagebuilder_enabled' => $data['pagebuilder_enabled'] ?? true,
                    'is_published' => $data['is_published'] ?? false,
                    'created_by' => Auth::id(),
                    'updated_by' => Auth::id(),
                    'order' => $data['order'] ?? 0,
                    'supports_categories' => $data['supports_categories'] ?? false,
                    'supports_tags' => $data['supports_tags'] ?? false,
                    'category_settings' => ($data['supports_categories'] ?? false) ? ($data['category_settings'] ?? []) : null,
                    'tag_settings' => ($data['supports_tags'] ?? false) ? ($data['tag_settings'] ?? []) : null,
                    'related_content_types' => $data['related_content_types'] ?? [],
                    'filter_settings' => $data['filter_settings'] ?? [],
                    'collection_settings' => $data['collection_settings'] ?? [],
                ]);

                // Always create default fields (title, excerpt, description, and featured_image)
                $defaultFields = [
                    [
                        'name' => 'Title',
                        'api_id' => 'title',
                        'type' => 'text',
                        'options' => [],
                        'validations' => ['required', 'string', 'max:255'],
                        'order' => 0,
                        'is_required' => true,
                        'is_unique' => false,
                        'is_translatable' => false,
                        'is_default' => true,
                    ],
                    [
                        'name' => 'Excerpt',
                        'api_id' => 'excerpt',
                        'type' => 'textarea',
                        'options' => [],
                        'validations' => ['nullable', 'string', 'max:1000'],
                        'order' => 1,
                        'is_required' => false,
                        'is_unique' => false,
                        'is_translatable' => false,
                        'is_default' => true,
                    ],
                    [
                        'name' => 'Description',
                        'api_id' => 'description',
                        'type' => 'richtext',
                        'options' => [],
                        'validations' => ['nullable', 'string'],
                        'order' => 2,
                        'is_required' => false,
                        'is_unique' => false,
                        'is_translatable' => false,
                        'is_default' => true,
                    ],
                    [
                        'name' => 'Featured Image',
                        'api_id' => 'featured_image',
                        'type' => 'image',
                        'options' => ['multiple' => false],
                        'validations' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
                        'order' => 3,
                        'is_required' => false,
                        'is_unique' => false,
                        'is_translatable' => false,
                        'is_default' => true,
                    ],
                ];

                // Create default fields first
                foreach ($defaultFields as $fieldData) {
                    ContentTypeField::create([
                        'content_type_id' => $contentType->id,
                        'name' => $fieldData['name'],
                        'api_id' => $fieldData['api_id'],
                        'type' => $fieldData['type'],
                        'options' => $fieldData['options'],
                        'validations' => $fieldData['validations'],
                        'order' => $fieldData['order'],
                        'is_required' => $fieldData['is_required'],
                        'is_unique' => $fieldData['is_unique'],
                        'is_translatable' => $fieldData['is_translatable'],
                        'is_default' => $fieldData['is_default'],
                    ]);
                }

                // Create additional fields if provided
                if (isset($data['fields']) && is_array($data['fields'])) {
                    foreach ($data['fields'] as $index => $fieldData) {
                        ContentTypeField::create([
                            'content_type_id' => $contentType->id,
                            'name' => $fieldData['name'],
                            'api_id' => $fieldData['api_id'],
                            'type' => $fieldData['type'],
                            'options' => $fieldData['options'] ?? [],
                            'validations' => $fieldData['validations'] ?? [],
                            'order' => $index + 4, // Start after default fields (title, excerpt, description, featured_image)
                            'is_required' => $fieldData['is_required'] ?? false,
                            'is_unique' => $fieldData['is_unique'] ?? false,
                            'is_translatable' => $fieldData['is_translatable'] ?? false,
                            'is_default' => false,
                        ]);
                    }
                }
            });

            // After transaction is committed, update fields JSON and create table
            if ($contentType) {
                // Reload the content type to get the fields from database
                $contentType->load(['contentTypeFields' => function ($query) {
                    $query->orderBy('order');
                }]);

                // Update the fields JSON column with the correct data from database
                $orderedFields = $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => (string) $field->id,
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'options' => $field->options,
                        'validations' => $field->validations,
                        'order' => $field->order,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                        'is_default' => $field->is_default,
                    ];
                })->toArray();

                $contentType->update(['fields' => $orderedFields]);

                // Create dynamic table
                $contentType->createDynamicTable();
            }

            return redirect()->route('admin.content-types.index', ['api_id' => $contentType->api_id])
                ->with('success', 'Content type created successfully!');
        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to create content type: '.$e->getMessage(),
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
                        'id' => (string) $field->id,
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
                        'is_default' => $field->is_default,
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
                'fields' => $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => (string) $field->id,
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'options' => $field->options,
                        'validations' => $field->validations,
                        'order' => $field->order,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                        'is_default' => $field->is_default,
                    ];
                }),
                'supports_categories' => $contentType->supports_categories,
                'supports_tags' => $contentType->supports_tags,
                'category_settings' => $contentType->category_settings ?? $defaultCategorySettings,
                'tag_settings' => $contentType->tag_settings ?? $defaultTagSettings,
                'related_content_types' => $contentType->related_content_types ?? [],
                'filter_settings' => $contentType->filter_settings ?? [],
                'collection_settings' => $contentType->collection_settings ?? [],
                'container_settings' => $contentType->container_settings ?? [],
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
        $request->validate([
            'name' => 'required|string|max:255',
            'api_id' => 'required|string|max:255|regex:/^[a-z][a-z0-9_]*$/|unique:content_types,api_id,'.$contentType->id,
            'singular_name' => 'required|string|max:255',
            'plural_name' => 'required|string|max:255',
            'kind' => 'required|in:collection,single',
            'description' => 'nullable|string',
            'is_translatable' => 'boolean',
            'icon' => 'nullable|string',
            'order' => 'integer|min:0',
            'supports_categories' => 'boolean',
            'supports_tags' => 'boolean',
            'category_settings' => 'nullable|array',
            'tag_settings' => 'nullable|array',
            'filter_settings' => 'nullable|array',
            'collection_settings' => 'nullable|array',
            'fields' => 'required|array|min:1',
            'fields.*.name' => 'required|string|max:255',
            'fields.*.api_id' => 'required|string|max:64|regex:/^[a-z][a-z0-9_]*$/',
            'fields.*.type' => 'required|string',
            'fields.*.is_required' => 'boolean',
            'fields.*.is_unique' => 'boolean',
            'fields.*.is_translatable' => 'boolean',
            'fields.*.options' => 'nullable|array',
            'fields.*.validations' => 'nullable|array',
            'fields.*.order' => 'integer|min:0',
            'fields.*.layout' => 'nullable|array',
        ]);
        DB::transaction(function () use ($request, $contentType) {
            $contentType->update([
                'name' => $request->name,
                'api_id' => $request->api_id,
                'singular_name' => $request->singular_name,
                'plural_name' => $request->plural_name,
                'kind' => $request->kind,
                'description' => $request->description,
                'is_translatable' => $request->is_translatable,
                'icon' => $request->icon,
                'order' => $request->order ?? 0,
                'supports_categories' => $request->supports_categories,
                'supports_tags' => $request->supports_tags,
                'category_settings' => $request->category_settings,
                'tag_settings' => $request->tag_settings,
                'filter_settings' => $request->filter_settings ?? $contentType->filter_settings ?? [],
                'collection_settings' => $request->collection_settings ?? $contentType->collection_settings ?? [],
            ]);

            // Update only the ContentTypeField records (DML)
            $contentType->contentTypeFields()->delete();
            foreach ($request->fields as $index => $fieldData) {
                ContentTypeField::create([
                    'content_type_id' => $contentType->id,
                    'name' => $fieldData['name'],
                    'api_id' => $fieldData['api_id'],
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? [],
                    'validations' => $fieldData['validations'] ?? [],
                    'order' => $fieldData['order'] ?? $index,
                    'is_required' => $fieldData['is_required'] ?? false,
                    'is_unique' => $fieldData['is_unique'] ?? false,
                    'is_translatable' => $fieldData['is_translatable'] ?? false,
                ]);
            }
        });

        // After transaction is committed, update the fields JSON column (triggers DDL)
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        $orderedFields = $contentType->contentTypeFields->map(function ($field) {
            return [
                'id' => (string) $field->id,
                'name' => $field->name,
                'api_id' => $field->api_id,
                'type' => $field->type,
                'options' => $field->options,
                'validations' => $field->validations,
                'order' => $field->order,
                'is_required' => $field->is_required,
                'is_unique' => $field->is_unique,
                'is_translatable' => $field->is_translatable,
                'is_default' => $field->is_default ?? false,
            ];
        })->toArray();

        $contentType->update(['fields' => $orderedFields]);

        return redirect()->route('admin.content-types.index', ['api_id' => $contentType->api_id])
            ->with('success', 'Content type updated successfully');
    }

    /**
     * Remove the specified content type.
     */
    public function destroy(ContentType $contentType)
    {
        $contentType->forceDelete();

        return redirect()->route('admin.content-types.index')->with('success', 'Content type permanently deleted.');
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
        $contentTypes = ContentType::orderBy('order')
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
                    'is_api_enabled' => $contentType->is_api_enabled ?? false,
                    'supports_categories' => $contentType->supports_categories ?? false,
                    'supports_tags' => $contentType->supports_tags ?? false,
                ];
            });

        return response()->json([
            'data' => $contentTypes,
        ]);
    }

    /**
     * Bulk actions for content types.
     */
    public function bulkAction(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:content_types,id',
            'action' => 'required|string|in:delete,duplicate,publish,unpublish',
        ]);
        $ids = $request->input('ids');
        $action = $request->input('action');
        switch ($action) {
            case 'delete':
                $contentTypes = ContentType::whereIn('id', $ids)->get();
                foreach ($contentTypes as $contentType) {
                    $contentType->forceDelete();
                }
                $message = 'Content types permanently deleted.';
                break;

            case 'publish':
                ContentType::whereIn('id', $ids)->update([
                    'is_published' => true,
                    'updated_by' => Auth::id(),
                ]);
                $message = 'Content types published successfully.';
                break;

            case 'unpublish':
                ContentType::whereIn('id', $ids)->update([
                    'is_published' => false,
                    'updated_by' => Auth::id(),
                ]);
                $message = 'Content types unpublished successfully.';
                break;

            case 'duplicate':
                foreach ($ids as $id) {
                    $original = ContentType::with('contentTypeFields')->find($id);
                    if ($original) {
                        $baseName = $original->name.' Copy';
                        $baseApiId = $original->api_id.'_copy';
                        $apiId = $baseApiId;
                        $count = 1;
                        while (ContentType::where('api_id', $apiId)->exists()) {
                            $apiId = $baseApiId.'_'.$count++;
                        }
                        $contentType = ContentType::create([
                            'name' => $baseName,
                            'api_id' => $apiId,
                            'singular_name' => $original->singular_name.' Copy',
                            'plural_name' => $original->plural_name.' Copy',
                            'kind' => $original->kind,
                            'description' => $original->description,
                            'icon' => $original->icon,
                            'fields' => $original->fields,
                            'table_name' => 'content_' + $apiId,
                            'is_translatable' => $original->is_translatable,
                            'frontend_slug' => $original->frontend_slug,
                            'url_pattern' => $original->url_pattern,
                            'is_frontend_enabled' => $original->is_frontend_enabled,
                            'pagebuilder_enabled' => $original->pagebuilder_enabled,
                            'is_published' => false,
                            'created_by' => Auth::id(),
                            'updated_by' => Auth::id(),
                            'order' => $original->order,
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

        if ($direction === 'up') {
            // Find the content type with the next lower order within the same status
            $previousContentType = ContentType::where('status', $currentStatus)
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
            // Find the content type with the next higher order within the same status
            $nextContentType = ContentType::where('status', $currentStatus)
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
     * Duplicate a content type and its fields.
     */
    public function duplicate($id, Request $request)
    {
        $original = ContentType::with(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }])->findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'api_id' => 'required|string|max:255|regex:/^[a-z0-9_]+$/|unique:content_types,api_id',
            'singular_name' => 'nullable|string|max:255',
            'plural_name' => 'nullable|string|max:255',
            'is_translatable' => 'sometimes|boolean',
            'is_published' => 'sometimes|boolean',
            'supports_categories' => 'sometimes|boolean',
            'supports_tags' => 'sometimes|boolean',
        ]);

        $apiId = $validated['api_id'];
        $tableName = $original->kind === 'single'
            ? 'content_single_'.$apiId
            : 'content_'.$apiId;

        $nextOrder = (int) ContentType::max('order') + 1;
        $supportsCategories = $request->boolean('supports_categories', $original->supports_categories);
        $supportsTags = $request->boolean('supports_tags', $original->supports_tags);

        $contentType = DB::transaction(function () use ($original, $validated, $apiId, $tableName, $nextOrder, $request, $supportsCategories, $supportsTags) {
            $contentType = ContentType::create([
                'name' => $validated['name'],
                'api_id' => $apiId,
                'singular_name' => $validated['singular_name'] ?? $validated['name'],
                'plural_name' => $validated['plural_name'] ?? $validated['name'].'s',
                'kind' => $original->kind,
                'description' => $original->description,
                'icon' => $original->icon,
                'options' => $original->options,
                'fields' => [],
                'container_settings' => $original->container_settings,
                'table_name' => $tableName,
                'is_translatable' => $request->boolean('is_translatable', $original->is_translatable),
                'frontend_slug' => null,
                'url_pattern' => $original->url_pattern,
                'is_frontend_enabled' => $original->is_frontend_enabled,
                'pagebuilder_enabled' => $original->pagebuilder_enabled,
                'is_published' => $request->boolean('is_published', false),
                'is_system' => false,
                'created_by' => Auth::id(),
                'updated_by' => Auth::id(),
                'order' => $nextOrder,
                'supports_categories' => $supportsCategories,
                'supports_tags' => $supportsTags,
                'category_settings' => $supportsCategories ? $original->category_settings : null,
                'tag_settings' => $supportsTags ? $original->tag_settings : null,
                'related_content_types' => $original->related_content_types,
                'filter_settings' => $original->filter_settings,
                'collection_settings' => $original->collection_settings,
            ]);

            foreach ($original->contentTypeFields as $field) {
                $fieldCopy = $field->replicate();
                $fieldCopy->content_type_id = $contentType->id;
                $fieldCopy->save();
            }

            return $contentType;
        });

        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        $orderedFields = $contentType->contentTypeFields->map(function ($field) {
            return [
                'id' => (string) $field->id,
                'name' => $field->name,
                'api_id' => $field->api_id,
                'type' => $field->type,
                'options' => $field->options,
                'validations' => $field->validations,
                'order' => $field->order,
                'is_required' => $field->is_required,
                'is_unique' => $field->is_unique,
                'is_translatable' => $field->is_translatable,
                'is_default' => $field->is_default,
            ];
        })->toArray();

        $contentType->update(['fields' => $orderedFields]);
        $contentType->createDynamicTable();

        return redirect()->route('admin.content-types.index', ['api_id' => $contentType->api_id])
            ->with('success', 'Content type duplicated successfully.');
    }

    /**
     * Export a content type as JSON.
     */
    public function export($id, ContentTypeImportExportService $importExportService)
    {
        $contentType = ContentType::findOrFail($id);
        $payload = $importExportService->export($contentType);
        $filename = 'content-type-'.$contentType->api_id.'-'.now()->format('Y-m-d').'.json';

        return response()->json($payload, 200, [
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }

    /**
     * Import a content type from JSON.
     */
    public function import(Request $request, ContentTypeImportExportService $importExportService)
    {
        $request->validate([
            'file' => 'required|file|mimes:json,txt|max:5120',
            'name' => 'nullable|string|max:255',
            'api_id' => 'nullable|string|max:255|regex:/^[a-z0-9_]+$/',
            'singular_name' => 'nullable|string|max:255',
            'plural_name' => 'nullable|string|max:255',
            'is_translatable' => 'sometimes|boolean',
            'is_published' => 'sometimes|boolean',
            'supports_categories' => 'sometimes|boolean',
            'supports_tags' => 'sometimes|boolean',
        ]);

        $raw = file_get_contents($request->file('file')->getRealPath());
        $payload = json_decode($raw, true);

        if (! is_array($payload)) {
            return back()->withErrors(['file' => 'The uploaded file is not valid JSON.']);
        }

        $overrides = array_filter([
            'name' => $request->input('name'),
            'api_id' => $request->input('api_id'),
            'singular_name' => $request->input('singular_name'),
            'plural_name' => $request->input('plural_name'),
        ], fn ($value) => $value !== null && $value !== '');

        foreach (['is_translatable', 'is_published', 'supports_categories', 'supports_tags'] as $field) {
            if ($request->has($field)) {
                $overrides[$field] = $request->boolean($field);
            }
        }

        $contentType = $importExportService->import($payload, $overrides);

        return redirect()->route('admin.content-types.index', ['api_id' => $contentType->api_id])
            ->with('success', 'Content type imported successfully.');
    }

    /**
     * Show the layout management page for editing ->container_settings
     */
    public function editLayout($id)
    {
        $contentType = ContentType::findOrFail($id);

        // Load fields from content_type_fields table with proper ordering
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        return Inertia::render('Admin/ContentTypes/LayoutEdit', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'fields' => $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => $field->id,
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                        'options' => $field->options,
                        'validations' => $field->validations,
                        'order' => $field->order,
                    ];
                }),
                'container_settings' => $contentType->container_settings ?? [],
            ],
        ]);
    }

    /**
     * Update only the layout/container_settings without touching fields
     */
    public function updateLayout(Request $request, $id)
    {
        $contentType = ContentType::findOrFail($id);
        $request->validate([
            'entryTitle' => 'required|string',
            'layout' => 'required|array',
        ]);

        $contentType->update([
            'container_settings' => [
                'entryTitle' => $request->entryTitle,
                'layout' => $request->layout,
            ],
        ]);

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'message' => 'Layout updated successfully']);
        }

        return redirect()->back()->with('success', 'Layout updated successfully');
    }

    private function updateContentTypeFields(ContentType $contentType, $fields)
    {
        // Delete existing fields
        $contentType->contentTypeFields()->delete();

        // Create new fields
        foreach ($fields as $index => $fieldData) {
            ContentTypeField::create([
                'content_type_id' => $contentType->id,
                'name' => $fieldData['name'],
                'api_id' => $fieldData['api_id'],
                'type' => $fieldData['type'],
                'options' => $fieldData['options'] ?? [],
                'validations' => $fieldData['validations'] ?? [],
                'order' => $fieldData['order'] ?? $index,
                'is_required' => $fieldData['is_required'] ?? false,
                'is_unique' => $fieldData['is_unique'] ?? false,
                'is_translatable' => $fieldData['is_translatable'] ?? false,
            ]);
        }

        // Reload the content type with ordered fields from the database
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        // Update the fields JSON column with the correct order from the database
        $orderedFields = $contentType->contentTypeFields->map(function ($field) {
            return [
                'id' => (string) $field->id,
                'name' => $field->name,
                'api_id' => $field->api_id,
                'type' => $field->type,
                'options' => $field->options,
                'validations' => $field->validations,
                'order' => $field->order,
                'is_required' => $field->is_required,
                'is_unique' => $field->is_unique,
                'is_translatable' => $field->is_translatable,
                'is_default' => $field->is_default,
            ];
        })->toArray();

        $contentType->update([
            'fields' => $orderedFields,
        ]);
    }

    /**
     * Return a minimal list of content types for the sidebar (id, name, kind, icon).
     */
    public function sidebarList()
    {
        $types = ContentType::select('id', 'name', 'api_id', 'singular_name', 'plural_name', 'description', 'options', 'fields', 'url_pattern', 'is_frontend_enabled', 'is_published', 'kind', 'icon')
            ->orderBy('order')
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $types]);
    }

    /**
     * Update only the fields of a content type (fields JSON, content_type_fields table, and DB table columns).
     */
    public function updateFields(Request $request, $id)
    {
        $contentType = ContentType::findOrFail($id);
        $request->validate([
            'fields' => 'required|array|min:1',
            'fields.*.name' => 'required|string|max:255',
            'fields.*.api_id' => 'required|string|max:64|regex:/^[a-z][a-z0-9_]*$/',
            'fields.*.type' => 'required|string',
            'fields.*.is_required' => 'boolean',
            'fields.*.is_unique' => 'boolean',
            'fields.*.is_translatable' => 'boolean',
            'fields.*.options' => 'nullable|array',
            'fields.*.validations' => 'nullable|array',
            'fields.*.order' => 'integer|min:0',
        ]);

        $fields = $request->fields;

        try {
            DB::transaction(function () use ($contentType, $fields) {
                // Use the new method to update field orders
                $contentType->updateFieldOrders($fields);

                // Reload the content type with ordered fields from the database
                $contentType->load(['contentTypeFields' => function ($query) {
                    $query->orderBy('order');
                }]);

                // Update the fields JSON column with the correct order from the database
                $orderedFields = $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'id' => (string) $field->id,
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
                })->toArray();

                $contentType->update([
                    'fields' => $orderedFields,
                ]);
            });

            // Do schema changes OUTSIDE the transaction
            $contentType->updateDynamicTable();

            // Return a redirect or Inertia response for Inertia requests
            return redirect()->back()->with('success', 'Fields updated successfully.');
        } catch (\Throwable $e) {
            \Log::error('Failed to update fields: '.$e->getMessage(), ['trace' => $e->getTraceAsString()]);

            return redirect()->back()->with('error', 'Failed to update fields: '.$e->getMessage());
        }
    }

    /**
     * Show the configuration edit page for a content type.
     */
    public function configurationsEdit($api_id)
    {
        // Get all content types for the sidebar, same as index
        $query = ContentType::with(['createdBy', 'updatedBy']);
        $query->whereNull('deleted_at');
        $contentTypes = $query->orderBy('order')->orderBy('name')->get();

        $contentTypes->transform(function ($contentType) {
            try {
                if (\Schema::hasTable($contentType->table_name)) {
                    $contentType->entries_count = \DB::table($contentType->table_name)->count();
                } else {
                    $contentType->entries_count = 0;
                }
            } catch (\Exception $e) {
                $contentType->entries_count = 0;
            }
            $contentType->order = $contentType->order ?? 0;
            $contentType->icon = $contentType->icon ?? null;

            return $contentType;
        });

        $contentType = ContentType::where('api_id', $api_id)->firstOrFail();

        // Load fields from content_type_fields table with proper ordering
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        $orderedFields = $contentType->contentTypeFields->map(function ($field) {
            return [
                'id' => (string) $field->id,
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
        })->toArray();

        return Inertia::render('Admin/ContentTypes/ConfigurationsEdit', [
            'contentTypes' => $contentTypes,
            'contentType' => $contentType,
            'fields' => $orderedFields,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Toggle the published status of a content type.
     */
    public function togglePublished(ContentType $contentType)
    {
        $contentType->update([
            'is_published' => ! $contentType->is_published,
            'updated_by' => Auth::id(),
        ]);

        $status = $contentType->is_published ? 'published' : 'draft';

        return back()->with('success', "Content type {$status} successfully.");
    }
}
