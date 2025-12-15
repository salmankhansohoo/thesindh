<?php

namespace App\Http\Controllers\Admin;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\ContentManager;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;
use App\Models\GlobalSetting;
use Illuminate\Support\Facades\Schema;
use Illuminate\Pagination\LengthAwarePaginator;

class ContentManagerController extends Controller
{
    /**
     * Show the Content Manager main page (all content types, not per content type)
     */
    public function index(Request $request, ContentType $contentType)
    {
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');

        // Separate queries for collection and single types
        $collectionQuery = ContentType::with(['createdBy', 'updatedBy'])
            ->where('kind', 'collection')
            ->whereNull('deleted_at');
        $singleQuery = ContentType::with(['createdBy', 'updatedBy'])
            ->where('kind', 'single')
            ->whereNull('deleted_at');

        if ($search) {
            $collectionQuery->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('api_id', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
            $singleQuery->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('api_id', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $collectionPaginator = $collectionQuery->orderBy('order')->orderBy('name')->paginate($perPage, ['*'], 'collection_page');
        $singlePaginator = $singleQuery->orderBy('order')->orderBy('name')->paginate($perPage, ['*'], 'single_page');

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

        $collectionPaginator->getCollection()->transform($transformType);
        $singlePaginator->getCollection()->transform($transformType);

        $tabCounts = [
            'all' => ContentType::whereNull('deleted_at')->count(),
            'trash' => ContentType::whereNotNull('deleted_at')->count(),
        ];
        $fieldTypes = ContentTypeField::getAvailableTypes();

        // Merge both paginated lists into one array and return as a single object
        $mergedData = array_merge($collectionPaginator->items(), $singlePaginator->items());
        // Optionally sort mergedData as needed (e.g., by kind, order, name)
        usort($mergedData, function($a, $b) {
            if ($a->kind === $b->kind) {
                if ($a->order === $b->order) {
                    return strcmp($a->name, $b->name);
                }
                return $a->order <=> $b->order;
            }
            return $a->kind === 'collection' ? -1 : 1;
        });
        // Use the larger paginator for pagination info
        $mainPaginator = $collectionPaginator->total() >= $singlePaginator->total() ? $collectionPaginator : $singlePaginator;
        $contentTypes = [
            'data' => $mergedData,
            'current_page' => $mainPaginator->currentPage(),
            'last_page' => $mainPaginator->lastPage(),
            'per_page' => $mainPaginator->perPage(),
            'total' => $mainPaginator->total() + $singlePaginator->total(),
            'links' => $mainPaginator->toArray()['links'],
        ];
        return Inertia::render('Admin/ContentManager/Index', [
            'contentTypes' => $contentTypes,
            'tabCounts' => $tabCounts,
            'filters' => ['search' => $search, 'per_page' => $perPage],
            'fieldTypes' => $fieldTypes,
        ]);
    }

    /**
     * Show the form for creating a new entry.
     */
    public function create(ContentType $contentType): Response
    {
        $fields = $contentType->contentTypeFields()->with('contentType')->get();

        $data = [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
                'supports_categories' => $contentType->supportsCategories(),
                'supports_tags' => $contentType->supportsTags(),
                'category_settings' => $contentType->getCategorySettings(),
                'tag_settings' => $contentType->getTagSettings(),
            ],
            'fields' => $fields->map(function ($field) {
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
                    'validation_rules' => $field->getValidationRules(),
                ];
            }),
            'container_settings' => $contentType->container_settings ?? [],
        ];

        // Add categories and tags data for collections
        if ($contentType->supportsCategories()) {
            $data['categories'] = \App\Models\Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                ];
            });
        }

        if ($contentType->supportsTags()) {
            $data['tags'] = \App\Models\Tag::orderBy('name')->get()->map(function ($tag) {
                return [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ];
            });
        }

        return Inertia::render('Admin/ContentManager/Create', $data);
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

        // Add slug validation if not already present
        if (!isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:' . $contentType->table_name . ',slug';
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && !empty($data['title'])) {
            $data['slug'] = \Illuminate\Support\Str::slug($data['title']);
            
            // Ensure slug uniqueness only if table_name exists
            if (!empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->exists()) {
                    $data['slug'] = $baseSlug . '-' . $counter;
                    $counter++;
                }
            }
        }

        // Extract SEO fields
        $seo_settings = [
            'meta_title' => $request->input('meta_title', $data['title'] ?? ''),
            'meta_description' => $request->input('meta_description', $data['description'] ?? ''),
            'meta_keywords' => $request->input('meta_keywords', ''),
        ];
        unset($data['meta_title'], $data['meta_description'], $data['meta_keywords']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['created_by'] = Auth::id();
            $entryData['updated_by'] = Auth::id();
            
            if ($status === 'published') {
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            }

            // Create the entry
            $entryId = $contentType->createEntry($entryData);

            DB::commit();

            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('success', ucfirst($contentType->singular_name) . ' created successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => 'Failed to create entry: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Display the specified entry.
     */
    public function show(ContentType $contentType, $id): Response
    {
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        $entryArr = (array) $entry;
        // Populate SEO fields from seo_settings if present
        if (!empty($entryArr['seo_settings'])) {
            $seo = is_array($entryArr['seo_settings']) ? $entryArr['seo_settings'] : json_decode($entryArr['seo_settings'], true);
            $entryArr['meta_title'] = $seo['meta_title'] ?? '';
            $entryArr['meta_description'] = $seo['meta_description'] ?? '';
            $entryArr['meta_keywords'] = $seo['meta_keywords'] ?? '';
        } else {
            $entryArr['meta_title'] = '';
            $entryArr['meta_description'] = '';
            $entryArr['meta_keywords'] = '';
        }

        // Get categories and tags for this entry
        if ($contentType->supportsCategories()) {
            $entryArr['categories'] = $contentType->getEntryCategories($id);
        }

        if ($contentType->supportsTags()) {
            $entryArr['tags'] = $contentType->getEntryTags($id);
        }

        return Inertia::render('Admin/ContentManager/Show', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
                'supports_categories' => $contentType->supportsCategories(),
                'supports_tags' => $contentType->supportsTags(),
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
            'entry' => $entryArr,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Show the form for editing the specified entry.
     */
    public function edit(ContentType $contentType, $id): Response
    {
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        $entryArr = (array) $entry;
        // Populate SEO fields from seo_settings if present
        if (!empty($entryArr['seo_settings'])) {
            $seo = is_array($entryArr['seo_settings']) ? $entryArr['seo_settings'] : json_decode($entryArr['seo_settings'], true);
            $entryArr['meta_title'] = $seo['meta_title'] ?? '';
            $entryArr['meta_description'] = $seo['meta_description'] ?? '';
            $entryArr['meta_keywords'] = $seo['meta_keywords'] ?? '';
        } else {
            $entryArr['meta_title'] = '';
            $entryArr['meta_description'] = '';
            $entryArr['meta_keywords'] = '';
        }

        // Get categories and tags for this entry
        if ($contentType->supportsCategories()) {
            $entryArr['category_ids'] = $contentType->getEntryCategories($id)->pluck('id')->toArray();
        }

        if ($contentType->supportsTags()) {
            $entryArr['tag_ids'] = $contentType->getEntryTags($id)->pluck('id')->toArray();
        }

        $data = [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'is_translatable' => $contentType->is_translatable,
                'pagebuilder_enabled' => (bool) $contentType->pagebuilder_enabled,
                'supports_categories' => $contentType->supportsCategories(),
                'supports_tags' => $contentType->supportsTags(),
                'category_settings' => $contentType->getCategorySettings(),
                'tag_settings' => $contentType->getTagSettings(),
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
            'entry' => $entryArr,
            'container_settings' => $contentType->container_settings ?? [],
        ];

        // Add categories and tags data for collections
        if ($contentType->supportsCategories()) {
            $data['categories'] = \App\Models\Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                ];
            });
        }

        if ($contentType->supportsTags()) {
            $data['tags'] = \App\Models\Tag::orderBy('name')->get()->map(function ($tag) {
                return [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ];
            });
        }

        return Inertia::render('Admin/ContentManager/Edit', $data);
    }

    /**
     * Update the specified entry.
     */
    public function update(Request $request, ContentType $contentType, $id)
    {
        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published'];
        
        // Check if entry exists
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }
        
        // Build validation rules from fields
        foreach ($fields as $field) {
            $validationRules = $field->getValidationRules();
            
            // For unique fields, exclude current entry from validation
            if ($field->is_unique) {
                $validationRules = array_map(function ($rule) use ($contentType, $id, $field) {
                    if (str_starts_with($rule, 'unique:')) {
                        return $rule . ',' . $field->api_id . ',' . $id;
                    }
                    return $rule;
                }, $validationRules);
            }
            
            $rules[$field->api_id] = $validationRules;
        }

        // Add slug validation if not already present
        if (!isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:' . $contentType->table_name . ',slug,' . $id;
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && !empty($data['title'])) {
            $data['slug'] = \Illuminate\Support\Str::slug($data['title']);
            
            // Ensure slug uniqueness only if table_name exists
            if (!empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->where('id', '!=', $id)->exists()) {
                    $data['slug'] = $baseSlug . '-' . $counter;
                    $counter++;
                }
            }
        }

        // Extract SEO fields
        $seo_settings = [
            'meta_title' => $request->input('meta_title', $data['title'] ?? ''),
            'meta_description' => $request->input('meta_description', $data['description'] ?? ''),
            'meta_keywords' => $request->input('meta_keywords', ''),
        ];
        unset($data['meta_title'], $data['meta_description'], $data['meta_keywords']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['updated_by'] = Auth::id();
            $entryData['updated_at'] = now();
            
            if ($status === 'published' && $entry->status !== 'published') {
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            } elseif ($status !== 'published') {
                $entryData['published_at'] = null;
                $entryData['published_by'] = null;
            }

            // Update the entry
            $contentType->updateEntry($id, $entryData);

            DB::commit();

            return redirect()->route('admin.content-manager.show', [$contentType, $id])
                ->with('success', ucfirst($contentType->singular_name) . ' updated successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => 'Failed to update entry: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Remove the specified entry.
     */
    public function destroy(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        try {
            if (isset($entry->deleted_at) && $entry->deleted_at) {
                // Permanently delete if already trashed
                $contentType->forceDeleteEntry($id);
                $msg = ucfirst($contentType->singular_name) . ' permanently deleted!';
            } else {
                // Soft delete (move to trash)
                $contentType->deleteEntry($id);
                $msg = ucfirst($contentType->singular_name) . ' moved to trash!';
            }

            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('success', $msg);

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to delete entry: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * Restore a trashed entry.
     */
    public function restore(ContentType $contentType, $id, Request $request)
    {
        $entry = $contentType->getEntry($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }
        try {
            $contentType->restoreEntry($id);
            // Preserve the tab if provided, default to 'published'
            $tab = $request->get('tab', 'published');
            return redirect()->route('admin.content-manager.index', [$contentType, 'tab' => $tab])
                ->with('success', ucfirst($contentType->singular_name) . ' restored successfully!');
        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to restore entry: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * Toggle the published status of an entry.
     */
    public function togglePublished(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        $newStatus = $entry->status === 'published' ? 'draft' : 'published';
        $updateData = ['status' => $newStatus];

        if ($newStatus === 'published') {
            $updateData['published_at'] = now();
            $updateData['published_by'] = Auth::id();
        } else {
            $updateData['published_at'] = null;
            $updateData['published_by'] = null;
        }

        $contentType->updateEntry($id, $updateData);

        $status = $newStatus === 'published' ? 'published' : 'unpublished';

        return back()->with('success', ucfirst($contentType->singular_name) . " {$status} successfully!");
    }

    /**
     * Bulk actions for entries.
     */
    public function bulkAction(Request $request, ContentType $contentType)
    {
        $validator = Validator::make($request->all(), [
            'action' => 'required|in:publish,unpublish,delete,duplicate',
            'entries' => 'required|array|min:1',
            'entries.*' => 'integer|exists:' . $contentType->table_name . ',id',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        $action = $request->input('action');
        $entryIds = $request->input('entries');

        try {
            DB::beginTransaction();

            foreach ($entryIds as $entryId) {
                switch ($action) {
                    case 'publish':
                        DB::table($contentType->table_name)->whereIn('id', $entryIds)->update([
                            'status' => 'published',
                            'published_at' => now(),
                            'published_by' => Auth::id(),
                        ]);
                        break;
                    case 'unpublish':
                        DB::table($contentType->table_name)->whereIn('id', $entryIds)->update([
                            'status' => 'draft',
                            'published_at' => null,
                            'published_by' => null,
                        ]);
                        break;
                    case 'delete':
                        $contentType->deleteEntry($entryId);
                        break;
                    case 'duplicate':
                        $entry = $contentType->getEntry($entryId);
                        if ($entry) {
                            $data = (array) $entry;
                            unset(
                                $data['id'], $data['created_at'], $data['updated_at'], $data['deleted_at'],
                                $data['published_at'], $data['published_by'], $data['created_by'], $data['updated_by'],
                                $data['created_by_name'], $data['updated_by_name'], $data['published_by_name']
                            );
                            if (isset($data['slug'])) {
                                $data['slug'] = $data['slug'] . '-copy-' . time() . '-' . rand(1000,9999);
                            }
                            // Append ' (Copy)' to title if present
                            if (isset($data['title'])) {
                                $data['title'] .= ' (Copy)';
                            }
                            $data['status'] = 'draft';
                            $contentType->createEntry($data);
                        }
                        break;
                }
            }

            DB::commit();

            $count = count($entryIds);
            $actionText =
                $action === 'delete' ? 'deleted'
                : ($action === 'publish' ? 'published'
                : ($action === 'unpublish' ? 'unpublished'
                : ($action === 'duplicate' ? 'duplicated' : $action)));

            return back()->with('success', "{$count} entries {$actionText} successfully!");

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => 'Failed to perform bulk action: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * Duplicate an entry.
     */
    public function duplicate(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }
        $data = (array) $entry;
        // Remove system and name fields
        unset(
            $data['id'], $data['created_at'], $data['updated_at'], $data['deleted_at'],
            $data['published_at'], $data['published_by'], $data['created_by'], $data['updated_by'],
            $data['created_by_name'], $data['updated_by_name'], $data['published_by_name']
        );
        // Remove slug if present (to avoid unique constraint)
        if (isset($data['slug'])) {
            $data['slug'] = $data['slug'] . '-copy-' . time();
        }
        // Append ' (Copy)' to title if present
        if (isset($data['title'])) {
            $data['title'] .= ' (Copy)';
        }
        // Always set status to draft
        $data['status'] = 'draft';
        try {
            $contentType->createEntry($data);
        } catch (\Exception $e) {
            \Log::error('Duplicate failed: ' . $e->getMessage(), ['exception' => $e]);
            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('error', 'Failed to duplicate entry: ' . $e->getMessage());
        }
        return redirect()->route('admin.content-manager.index', $contentType)
            ->with('success', 'Entry duplicated successfully!');
    }

    /**
     * Save page builder data for dynamic content.
     */
    public function savePageBuilder(Request $request, ContentType $contentType, $id)
    {
        $request->validate([
            'page_builder_data' => 'required|array',
        ]);

        $entry = $contentType->getEntry($id);
        if (!$entry) {
            return back()->with('error', 'Entry not found.');
        }

        // Update the entry with page builder data
        $contentType->updateEntry($id, [
            'page_builder_data' => $request->input('page_builder_data'),
        ]);

        return back()->with('success', 'Page builder content saved successfully.');
    }

    // ==================== CATEGORIES MANAGEMENT ====================

    /**
     * Display a listing of categories for a content type.
     */
    public function categories(ContentType $contentType): Response
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        // Get categories with hierarchical structure
        $categories = \App\Models\Category::with('children', 'parent')
            ->whereNull('parent_id')
            ->orderBy('order')
            ->orderBy('name')
            ->get();

        // Transform to hierarchical structure
        $hierarchicalCategories = $categories->map(function ($category) {
            return $this->transformCategoryToHierarchical($category);
        });

        return Inertia::render('Admin/ContentManager/Categories/Index', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'categories' => $hierarchicalCategories,
            'flatCategories' => \App\Models\Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'parent_id' => $category->parent_id,
                ];
            }),
            'errors' => session('errors') ? session('errors')->getBag('default')->getMessages() : [],
        ]);
    }

    /**
     * Transform category to hierarchical structure.
     */
    private function transformCategoryToHierarchical($category)
    {
        $data = [
            'id' => $category->id,
            'name' => $category->name,
            'slug' => $category->slug,
            'description' => $category->description,
            'parent_id' => $category->parent_id,
            'order' => $category->order,
            'created_at' => $category->created_at,
            'updated_at' => $category->updated_at,
            'children' => [],
        ];

        if ($category->children->count() > 0) {
            $data['children'] = $category->children->map(function ($child) {
                return $this->transformCategoryToHierarchical($child);
            });
        }

        return $data;
    }

    /**
     * Show the form for creating a new category.
     */
    public function createCategory(ContentType $contentType): Response
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        return Inertia::render('Admin/ContentManager/Categories/Create', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'flatCategories' => \App\Models\Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'parent_id' => $category->parent_id,
                ];
            }),
        ]);
    }

    /**
     * Store a newly created category.
     */
    public function storeCategory(Request $request, ContentType $contentType)
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $category = \App\Models\Category::create([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: \Illuminate\Support\Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
        ]);

        return redirect()->route('admin.content-manager.categories.index', $contentType)
            ->with('success', 'Category created successfully.');
    }

    /**
     * Show the form for editing a category.
     */
    public function editCategory(ContentType $contentType, \App\Models\Category $category): Response
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        return Inertia::render('Admin/ContentManager/Categories/Edit', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'category' => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'description' => $category->description,
                'parent_id' => $category->parent_id,
                'order' => $category->order,
            ],
            'flatCategories' => \App\Models\Category::where('id', '!=', $category->id)
                ->orderBy('name')
                ->get()
                ->map(function ($cat) {
                    return [
                        'id' => $cat->id,
                        'name' => $cat->name,
                        'parent_id' => $cat->parent_id,
                    ];
                }),
        ]);
    }

    /**
     * Update the specified category.
     */
    public function updateCategory(Request $request, ContentType $contentType, \App\Models\Category $category)
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug,' . $category->id,
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $category->update([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: \Illuminate\Support\Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
        ]);

        return redirect()->route('admin.content-manager.categories.index', $contentType)
            ->with('success', 'Category updated successfully.');
    }

    /**
     * Remove the specified category.
     */
    public function destroyCategory(ContentType $contentType, \App\Models\Category $category)
    {
        if (!$contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        $category->delete();

        return redirect()->route('admin.content-manager.categories.index', $contentType)
            ->with('success', 'Category deleted successfully.');
    }

    // ==================== TAGS MANAGEMENT ====================

    /**
     * Display a listing of tags for a content type.
     */
    public function tags(ContentType $contentType): Response
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        // Get tags with hierarchical structure
        $tags = \App\Models\Tag::with('children', 'parent')
            ->whereNull('parent_id')
            ->orderBy('order')
            ->orderBy('name')
            ->get();

        // Transform to hierarchical structure
        $hierarchicalTags = $tags->map(function ($tag) {
            return $this->transformTagToHierarchical($tag);
        });

        return Inertia::render('Admin/ContentManager/Tags/Index', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'tags' => $hierarchicalTags,
            'flatTags' => \App\Models\Tag::orderBy('name')->get()->map(function ($tag) {
                return [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                    'parent_id' => $tag->parent_id,
                ];
            }),
            'errors' => session('errors') ? session('errors')->getBag('default')->getMessages() : [],
        ]);
    }

    /**
     * Transform tag to hierarchical structure.
     */
    private function transformTagToHierarchical($tag)
    {
        $data = [
            'id' => $tag->id,
            'name' => $tag->name,
            'slug' => $tag->slug,
            'description' => $tag->description,
            'parent_id' => $tag->parent_id,
            'order' => $tag->order,
            'created_at' => $tag->created_at,
            'updated_at' => $tag->updated_at,
            'children' => [],
        ];

        if ($tag->children->count() > 0) {
            $data['children'] = $tag->children->map(function ($child) {
                return $this->transformTagToHierarchical($child);
            });
        }

        return $data;
    }

    /**
     * Show the form for creating a new tag.
     */
    public function createTag(ContentType $contentType): Response
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        return Inertia::render('Admin/ContentManager/Tags/Create', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'flatTags' => \App\Models\Tag::orderBy('name')->get()->map(function ($tag) {
                return [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'parent_id' => $tag->parent_id,
                ];
            }),
        ]);
    }

    /**
     * Store a newly created tag.
     */
    public function storeTag(Request $request, ContentType $contentType)
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:tags,slug',
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:tags,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $tag = \App\Models\Tag::create([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: \Illuminate\Support\Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
        ]);

        return redirect()->route('admin.content-manager.tags.index', $contentType)
            ->with('success', 'Tag created successfully.');
    }

    /**
     * Show the form for editing a tag.
     */
    public function editTag(ContentType $contentType, \App\Models\Tag $tag): Response
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        return Inertia::render('Admin/ContentManager/Tags/Edit', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
            ],
            'tag' => [
                'id' => $tag->id,
                'name' => $tag->name,
                'slug' => $tag->slug,
                'description' => $tag->description,
                'parent_id' => $tag->parent_id,
                'order' => $tag->order,
            ],
            'flatTags' => \App\Models\Tag::where('id', '!=', $tag->id)
                ->orderBy('name')
                ->get()
                ->map(function ($t) {
                    return [
                        'id' => $t->id,
                        'name' => $t->name,
                        'parent_id' => $t->parent_id,
                    ];
                }),
        ]);
    }

    /**
     * Update the specified tag.
     */
    public function updateTag(Request $request, ContentType $contentType, \App\Models\Tag $tag)
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:tags,slug,' . $tag->id,
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:tags,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $tag->update([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: \Illuminate\Support\Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
        ]);

        return redirect()->route('admin.content-manager.tags.index', $contentType)
            ->with('success', 'Tag updated successfully.');
    }

    /**
     * Remove the specified tag.
     */
    public function destroyTag(ContentType $contentType, \App\Models\Tag $tag)
    {
        if (!$contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        $tag->delete();

        return redirect()->route('admin.content-manager.tags.index', $contentType)
            ->with('success', 'Tag deleted successfully.');
    }

    // ========================================
    // COLLECTION TYPE METHODS (with data table)
    // ========================================

    /**
     * Display a listing of entries for a collection content type.
     */
    public function collectionIndex(Request $request, $api_id): Response
    {
        $contentTypes = ContentType::with(['createdBy', 'updatedBy', 'contentTypeFields'])
            ->whereNull('deleted_at')
            ->orderBy('order')
            ->orderBy('name')
            ->get();
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $tab = $request->get('tab', 'all');

        $query = DB::table($contentType->table_name . ' as e')
            ->leftJoin('users as created_user', 'e.created_by', '=', 'created_user.id')
            ->leftJoin('users as updated_user', 'e.updated_by', '=', 'updated_user.id')
            ->leftJoin('users as published_user', 'e.published_by', '=', 'published_user.id')
            ->select(
                'e.*',
                'created_user.name as created_by_name',
                'updated_user.name as updated_by_name',
                'published_user.name as published_by_name'
            );

        // Apply tab filtering
        if ($tab === 'all') {
            $query->whereNull('e.deleted_at');
        } elseif ($tab === 'published') {
            $query->whereNull('e.deleted_at')->where('e.status', 'published');
        } elseif ($tab === 'draft') {
            $query->whereNull('e.deleted_at')->where('e.status', 'draft');
        } elseif ($tab === 'trash') {
            $query->whereNotNull('e.deleted_at');
        }

        // Apply search
        if ($search) {
            $fields = $contentType->contentTypeFields()->whereIn('type', ['text', 'textarea', 'richtext', 'email'])->pluck('api_id');
            $query->where(function ($q) use ($fields, $search) {
                foreach ($fields as $field) {
                    $q->orWhere('e.' . $field, 'LIKE', "%{$search}%");
                }
            });
        }

        $entries = $query->orderByDesc('e.created_at')->paginate($perPage);

        // Get tab counts
        $allCount = DB::table($contentType->table_name)->whereNull('deleted_at')->count();
        $publishedCount = DB::table($contentType->table_name)->whereNull('deleted_at')->where('status', 'published')->count();
        $draftsCount = DB::table($contentType->table_name)->whereNull('deleted_at')->where('status', 'draft')->count();
        $trashCount = DB::table($contentType->table_name)->whereNotNull('deleted_at')->count();

        return Inertia::render('Admin/ContentManager/IndexCMS', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'pagebuilder_enabled' => (bool) $contentType->pagebuilder_enabled,
                'frontend_slug' => $contentType->frontend_slug,
                'is_frontend_enabled' => (bool) $contentType->is_frontend_enabled,
            ],
            'entries' => $entries->getCollection()->map(function ($entry) {
                return (array) $entry;
            }),
            'pagination' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
                'links' => $entries->toArray()['links'],
            ],
            'search' => $search,
            'per_page' => $perPage,
            'tabCounts' => [
                'all' => $allCount,
                'active' => $publishedCount,
                'drafts' => $draftsCount,
                'trash' => $trashCount,
            ],
            'contentTypes' => $contentTypes,
        ]);
    }

    /**
     * Show the form for creating a new collection entry.
     */
    public function collectionCreate(Request $request, $api_id): Response
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();

        return Inertia::render('Admin/ContentManager/Create', [
            'contentType' => $contentType,
            'fields' => $fields,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Store a newly created collection entry.
     */
    public function collectionStore(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published'];
        
        // Build validation rules from fields
        foreach ($fields as $field) {
            $rules[$field->api_id] = $field->getValidationRules();
        }

        // Add slug validation if not already present
        if (!isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:' . $contentType->table_name . ',slug';
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && !empty($data['title'])) {
            $data['slug'] = \Illuminate\Support\Str::slug($data['title']);
            
            // Ensure slug uniqueness only if table_name exists
            if (!empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->exists()) {
                    $data['slug'] = $baseSlug . '-' . $counter;
                    $counter++;
                }
            }
        }

        // Extract SEO fields
        $seo_settings = [
            'meta_title' => $request->input('meta_title', $data['title'] ?? ''),
            'meta_description' => $request->input('meta_description', $data['description'] ?? ''),
            'meta_keywords' => $request->input('meta_keywords', ''),
        ];
        unset($data['meta_title'], $data['meta_description'], $data['meta_keywords']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['created_by'] = Auth::id();
            $entryData['updated_by'] = Auth::id();
            $entryData['created_at'] = now();
            $entryData['updated_at'] = now();
            
            if ($status === 'published') {
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            }

            // Create the entry
            $entryId = DB::table($contentType->table_name)->insertGetId($entryData);

            DB::commit();

            return redirect()->route('admin.content-manager.collection.index', $api_id)
                ->with('success', ucfirst($contentType->singular_name) . ' created successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => 'Failed to create entry: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Display the specified collection entry.
     */
    public function collectionShow(Request $request, $api_id, $id): Response
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        // Get entry with user names using joins
        $entry = DB::table($contentType->table_name . ' as e')
            ->leftJoin('users as created_user', 'e.created_by', '=', 'created_user.id')
            ->leftJoin('users as updated_user', 'e.updated_by', '=', 'updated_user.id')
            ->leftJoin('users as published_user', 'e.published_by', '=', 'published_user.id')
            ->select(
                'e.*',
                'created_user.name as created_by_name',
                'updated_user.name as updated_by_name',
                'published_user.name as published_by_name'
            )
            ->where('e.id', $id)
            ->first();
        
        if (!$entry) {
            abort(404);
        }

        return Inertia::render('Admin/ContentManager/Show', [
            'contentType' => $contentType,
            'entry' => (array) $entry,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Show the form for editing the specified collection entry.
     */
    public function collectionEdit(Request $request, $api_id, $id): Response
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        // Get entry with user names using joins
        $entry = DB::table($contentType->table_name . ' as e')
            ->leftJoin('users as created_user', 'e.created_by', '=', 'created_user.id')
            ->leftJoin('users as updated_user', 'e.updated_by', '=', 'updated_user.id')
            ->leftJoin('users as published_user', 'e.published_by', '=', 'published_user.id')
            ->select(
                'e.*',
                'created_user.name as created_by_name',
                'updated_user.name as updated_by_name',
                'published_user.name as published_by_name'
            )
            ->where('e.id', $id)
            ->first();
            
        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        
        if (!$entry) {
            abort(404);
        }

        return Inertia::render('Admin/ContentManager/Edit', [
            'contentType' => $contentType,
            'entry' => (array) $entry,
            'fields' => $fields,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Update the specified collection entry.
     */
    public function collectionUpdate(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $entry = DB::table($contentType->table_name)->find($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published'];
        
        // Build validation rules from fields
        foreach ($fields as $field) {
            $validationRules = $field->getValidationRules();
            
            // For unique fields, exclude current entry from validation
            if ($field->is_unique) {
                $validationRules = array_map(function ($rule) use ($contentType, $id, $field) {
                    if (str_starts_with($rule, 'unique:')) {
                        return $rule . ',' . $field->api_id . ',' . $id;
                    }
                    return $rule;
                }, $validationRules);
            }
            
            $rules[$field->api_id] = $validationRules;
        }

        // Add slug validation if not already present
        if (!isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:' . $contentType->table_name . ',slug,' . $id;
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && !empty($data['title'])) {
            $data['slug'] = \Illuminate\Support\Str::slug($data['title']);
            
            // Ensure slug uniqueness only if table_name exists
            if (!empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->where('id', '!=', $id)->exists()) {
                    $data['slug'] = $baseSlug . '-' . $counter;
                    $counter++;
                }
            }
        }

        // Extract SEO fields
        $seo_settings = [
            'meta_title' => $request->input('meta_title', $data['title'] ?? ''),
            'meta_description' => $request->input('meta_description', $data['description'] ?? ''),
            'meta_keywords' => $request->input('meta_keywords', ''),
        ];
        unset($data['meta_title'], $data['meta_description'], $data['meta_keywords']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['updated_by'] = Auth::id();
            $entryData['updated_at'] = now();
            
            if ($status === 'published' && $entry->status !== 'published') {
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            } elseif ($status !== 'published') {
                $entryData['published_at'] = null;
                $entryData['published_by'] = null;
            }

            // Update the entry
            DB::table($contentType->table_name)->where('id', $id)->update($entryData);

            DB::commit();

            return redirect()->route('admin.content-manager.collection.index', [$api_id, $id])
                ->with('success', ucfirst($contentType->singular_name) . ' updated successfully!');

        } catch (\Exception $e) {
            DB::rollBack();
            
            return back()->withErrors([
                'error' => 'Failed to update entry: ' . $e->getMessage()
            ])->withInput();
        }
    }

    /**
     * Remove the specified collection entry from storage.
     */
    public function collectionDestroy(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $entry = DB::table($contentType->table_name)->find($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        try {
            if (isset($entry->deleted_at) && $entry->deleted_at) {
                // Permanently delete if already trashed
                DB::table($contentType->table_name)->where('id', $id)->delete();
                $msg = ucfirst($contentType->singular_name) . ' permanently deleted!';
            } else {
                // Soft delete (move to trash)
                DB::table($contentType->table_name)->where('id', $id)->update(['deleted_at' => now()]);
                $msg = ucfirst($contentType->singular_name) . ' moved to trash!';
            }

            return redirect()->route('admin.content-manager.collection.index', $api_id)
                ->with('success', $msg);

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => 'Failed to delete entry: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * Toggle published status for collection entry.
     */
    public function collectionTogglePublished(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $entry = DB::table($contentType->table_name)->find($id);
        if (!$entry) {
            abort(404);
        }

        $newStatus = $entry->status === 'published' ? 'draft' : 'published';
        DB::table($contentType->table_name)->where('id', $id)->update(['status' => $newStatus]);
        
        return redirect()->back()->with('success', 'Status updated successfully.');
    }

    /**
     * Bulk actions for collection entries.
     */
    public function collectionBulkAction(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        $action = $request->input('action');
        $entryIds = $request->input('entries', []);
        
        if (empty($entryIds)) {
            return redirect()->back()->with('error', 'No entries selected.');
        }

        switch ($action) {
            case 'delete':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update(['deleted_at' => now()]);
                break;
            case 'restore':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update(['deleted_at' => null]);
                break;
            case 'publish':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update([
                    'status' => 'published',
                    'published_at' => now(),
                    'published_by' => Auth::id(),
                ]);
                break;
            case 'draft':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update([
                    'status' => 'draft',
                    'published_at' => null,
                    'published_by' => null,
                ]);
                break;
            case 'duplicate':
                $entries = DB::table($contentType->table_name)
                    ->whereIn('id', $entryIds)
                    ->get();

                foreach ($entries as $entry) {
                    $data = (array) $entry;
                    unset($data['id']); // Remove the primary key

                    // Optionally, modify fields to indicate duplication
                    if (isset($data['title'])) {
                        $data['title'] .= ' (Copy)';
                    }
                    if (isset($data['slug'])) {
                        $data['slug'] .= '-copy-' . uniqid();
                    }

                    $data['created_at'] = now();
                    $data['updated_at'] = now();

                    DB::table($contentType->table_name)->insert($data);
                }
                break;
            case 'delete_permanently':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->delete();
                break;
        }
        
        return redirect()->back()->with('success', 'Bulk action completed successfully.');
    }

    /**
     * Restore the specified collection entry.
     */
    public function collectionRestore(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        DB::table($contentType->table_name)->where('id', $id)->update(['deleted_at' => null]);
        
        return redirect()->back()->with('success', 'Entry restored successfully.');
    }

    /**
     * Duplicate the specified collection entry.
     */
    public function collectionDuplicate(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        
        $entry = DB::table($contentType->table_name)->find($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        try {
            // Duplicate logic here
            $newEntry = (array) $entry;
            unset($newEntry['id'], $newEntry['created_at'], $newEntry['updated_at'], $newEntry['deleted_at'],
                  $newEntry['published_at'], $newEntry['published_by'], $newEntry['created_by'], $newEntry['updated_by']);
            
            // Remove slug if present (to avoid unique constraint)
            if (isset($newEntry['slug'])) {
                $newEntry['slug'] = $newEntry['slug'] . '-copy-' . time() . '-' . rand(1000,9999);
            }
            
            // Append ' (Copy)' to title if present
            if (isset($newEntry['title'])) {
                $newEntry['title'] .= ' (Copy)';
            }
            
            $newEntry['status'] = 'draft';
            $newEntry['created_at'] = now();
            $newEntry['updated_at'] = now();
            $newEntry['created_by'] = Auth::id();
            $newEntry['updated_by'] = Auth::id();
            
            DB::table($contentType->table_name)->insert($newEntry);
            
            return redirect()->back()->with('success', 'Entry duplicated successfully.');
            
        } catch (\Exception $e) {
            return redirect()->back()->with('error', 'Failed to duplicate entry: ' . $e->getMessage());
        }
    }

    // ========================================
    // SINGLE TYPE METHODS (with form)
    // ========================================

    /**
     * Display the single content type form.
     */
    public function singleIndex(Request $request, $api_id): Response
    {
        // Single query to get all content types with their relationships
        $contentTypes = ContentType::with(['createdBy', 'updatedBy', 'contentTypeFields'])
            ->whereNull('deleted_at')
            ->orderBy('order')
            ->orderBy('name')
            ->get();
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'single')->firstOrFail();
        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        
        // Get the single entry data
        $entry = null;
        if (Schema::hasTable($contentType->table_name)) {
            $entry = DB::table($contentType->table_name)->first();
        }

        return Inertia::render('Admin/ContentManager/SingleIndex', [
            'contentType' => $contentType,
            'fields' => $fields,
            'entry' => $entry ? (array) $entry : null,
            'contentTypes' => $contentTypes,
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    /**
     * Update or create the single content type data.
     */
    public function singleUpdate(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'single')->firstOrFail();
        
        // Get fields for validation
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();
        
        // Build validation rules
        $validationRules = [];
        $fieldData = [];
        
        foreach ($fields as $field) {
            $rules = [];
            
            // Required validation
            if ($field->is_required) {
                $rules[] = 'required';
            } else {
                $rules[] = 'nullable';
            }
            
            // Type-specific validation
            switch ($field->type) {
                case 'text':
                case 'textarea':
                case 'richtext':
                    $rules[] = 'string';
                    if ($field->is_required) {
                        $rules[] = 'max:255';
                    }
                    break;
                case 'number':
                case 'integer':
                    $rules[] = 'numeric';
                    break;
                case 'decimal':
                    $rules[] = 'numeric';
                    break;
                case 'email':
                    $rules[] = 'email';
                    break;
                case 'url':
                    $rules[] = 'url';
                    break;
                case 'date':
                    $rules[] = 'date';
                    break;
                case 'datetime':
                    $rules[] = 'date';
                    break;
                case 'boolean':
                    $rules[] = 'boolean';
                    break;
                case 'json':
                    $rules[] = 'json';
                    break;
                case 'slug':
                    $rules[] = 'string';
                    $rules[] = 'max:255';
                    break;
                default:
                    $rules[] = 'string';
            }
            
            // Unique validation
            if ($field->is_unique) {
                $rules[] = 'unique:' . $contentType->table_name . ',' . $field->api_id;
            }
            
            $validationRules[$field->api_id] = $rules;
            $fieldData[$field->api_id] = $request->input($field->api_id);
        }
        
        // Add slug validation if slug is provided
        if ($request->has('slug') && $request->input('slug')) {
            $validationRules['slug'] = [
                'string',
                'max:255',
                'regex:/^[a-z0-9-]+$/',
            ];
        }
        
        // Validate the request
        $validator = Validator::make($request->all(), $validationRules);
        
        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }
        
        try {
            // Check if entry exists
            $existingEntry = null;
            if (Schema::hasTable($contentType->table_name)) {
                $existingEntry = DB::table($contentType->table_name)->first();
            }
            
            // Prepare data for insert/update
            $data = [];
            foreach ($fields as $field) {
                $value = $request->input($field->api_id);
                
                // Handle different field types
                switch ($field->type) {
                    case 'boolean':
                        $data[$field->api_id] = $value ? 1 : 0;
                        break;
                    case 'json':
                        $data[$field->api_id] = is_string($value) ? $value : json_encode($value);
                        break;
                    case 'date':
                    case 'datetime':
                        $data[$field->api_id] = $value ?: null;
                        break;
                    case 'number':
                    case 'integer':
                    case 'decimal':
                        $data[$field->api_id] = $value ?: null;
                        break;
                    default:
                        $data[$field->api_id] = $value;
                }
            }
            
            // Handle slug field separately (it might not be in the field configuration)
            if ($request->has('slug')) {
                $slug = $request->input('slug');
                if ($slug) {
                    // Ensure slug is unique for this content type
                    $slugExists = DB::table($contentType->table_name)
                        ->where('slug', $slug)
                        ->when($existingEntry, function ($query) use ($existingEntry) {
                            return $query->where('id', '!=', $existingEntry->id);
                        })
                        ->exists();
                    
                    if ($slugExists) {
                        return back()->withErrors(['slug' => 'This slug is already in use.'])->withInput();
                    }
                    
                    $data['slug'] = $slug;
                }
            }
            
            // Add metadata
            $data['updated_at'] = now();
            $data['updated_by'] = Auth::id();
            
            if ($existingEntry) {
                // Update existing entry
                DB::table($contentType->table_name)
                    ->where('id', $existingEntry->id)
                    ->update($data);
                    
                $message = 'Content updated successfully.';
            } else {
                // Create new entry
                $data['created_at'] = now();
                $data['created_by'] = Auth::id();
                $data['status'] = 'published'; // Default status for single types
                
                DB::table($contentType->table_name)->insert($data);
                $message = 'Content created successfully.';
            }
            
            return redirect()->route('admin.content-manager.single.index', $api_id)
                ->with('success', $message);
                
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Failed to save content: ' . $e->getMessage()])->withInput();
        }
    }

    /**
     * Get all content types for sidebar without pagination.
     */
    public function sidebarData(): \Illuminate\Http\JsonResponse
    {
        // Single query to get all content types with their relationships
        $allContentTypes = ContentType::with(['createdBy', 'updatedBy', 'contentTypeFields'])
            ->whereNull('deleted_at')
            ->orderBy('order')
            ->orderBy('name')
            ->get();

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
            
            // Transform fields if they exist
            if ($contentType->contentTypeFields) {
                $contentType->fields = $contentType->contentTypeFields->map(function ($field) {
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
                });
            }
            
            return $contentType;
        };

        $allContentTypes->transform($transformType);

        // Separate collection and single types from the single query result
        $collectionTypes = $allContentTypes->where('kind', 'collection');
        $singleTypes = $allContentTypes->where('kind', 'single');

        return response()->json([
            'collection_types' => $collectionTypes->toArray(),
            'single_types' => $singleTypes->toArray(),
            'total_collection' => $collectionTypes->count(),
            'total_single' => $singleTypes->count(),
            'total' => $allContentTypes->count(),
        ]);
    }

    /**
     * Preview a content manager entry (maintains admin session)
     */
    public function preview(Request $request, $api_id, $slug)
    {
        $contentType = ContentType::where('api_id', $api_id)->firstOrFail();
        
        // Check if content type is frontend enabled
        if (!$contentType->is_frontend_enabled) {
            abort(404, 'This content type is not enabled for frontend display.');
        }
        
        // Check if content type has frontend slug
        if (!$contentType->frontend_slug) {
            abort(404, 'This content type does not have a frontend slug configured.');
        }

        // For collection types, get entry by slug
        $entry = DB::table($contentType->table_name)->where('slug', $slug)->first();
        
        if (!$entry) {
            abort(404, 'Entry not found.');
        }
        
        // Get page builder data if it exists
        $pageBuilderData = \App\PageBuilder\Models\PageBuilderData::forContentManager($entry->id);
        
        // Directly render the frontend view with preview data
        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $entry,
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => true,
        ]);
    }

    /**
     * Preview a single content type entry (maintains admin session)
     */
    public function singlePreview(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->firstOrFail();
        
        // Check if content type is frontend enabled
        if (!$contentType->is_frontend_enabled) {
            abort(404, 'This content type is not enabled for frontend display.');
        }
        
        // Check if content type has frontend slug
        if (!$contentType->frontend_slug) {
            abort(404, 'This content type does not have a frontend slug configured.');
        }
        
        // For single content types, get the first (and only) entry
        $entry = DB::table($contentType->table_name)->first();
        
        if (!$entry) {
            abort(404, 'No content found for this single content type.');
        }
        
        // Get page builder data if it exists
        $pageBuilderData = \App\PageBuilder\Models\PageBuilderData::forContentManager($entry->id);
        
        // Directly render the frontend view with preview data
        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $entry,
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => true,
        ]);
    }
}
