<?php

namespace App\Http\Controllers\Admin;

use App\Models\ContentType;
use App\Models\DynamicContent;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;
use App\Models\GlobalSetting;
use Illuminate\Support\Facades\Schema;

class DynamicContentController extends Controller
{
    /**
     * Display a listing of entries for a content type.
     */
    public function index(Request $request, ContentType $contentType): Response
    {
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $page = $request->get('page', 1);

        $query = $contentType->getEntriesQuery(); // You may need to implement this to return a query builder

        // Search logic: search in text-like fields
        if ($search) {
            $searchFields = $fields->whereIn('type', ['text', 'textarea', 'richtext', 'markdown', 'slug', 'email', 'url'])->pluck('api_id');
            $query->where(function ($q) use ($searchFields, $search) {
                foreach ($searchFields as $field) {
                    $q->orWhere($field, 'LIKE', "%{$search}%");
                }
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
        
        // Tab counts (always total, not just current page)
        $table = $contentType->table_name;
        $allCount = Schema::hasTable($table) ? DB::table($table)->count() : 0;
        $publishedCount = Schema::hasTable($table) ? DB::table($table)->whereNull('deleted_at')->where('status', 'published')->count() : 0;
        $draftsCount = Schema::hasTable($table) ? DB::table($table)->whereNull('deleted_at')->where('status', 'draft')->count() : 0;
        $trashCount = Schema::hasTable($table) ? DB::table($table)->whereNotNull('deleted_at')->count() : 0;

        return Inertia::render('Admin/DynamicContent/Index', [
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
                    'id' => $field->id,
                    'name' => $field->name,
                    'api_id' => $field->api_id,
                    'type' => $field->type,
                    'is_required' => $field->is_required,
                    'is_unique' => $field->is_unique,
                    'is_translatable' => $field->is_translatable,
                ];
            }),
            'entries' => $entries->getCollection()->map(function ($entry) {
                return (array) $entry;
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
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();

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
                    'id' => $field->id,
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

        return Inertia::render('Admin/DynamicContent/Create', $data);
    }

    /**
     * Store a newly created entry.
     */
    public function store(Request $request, ContentType $contentType)
    {
        $fields = $contentType->contentTypeFields;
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
            $entryData['seo_settings'] = $seo_settings;
            
            if ($status === 'published') {
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            }

            // Create the entry
            $entryId = $contentType->createEntry($entryData);

            DB::commit();

            return redirect()->route('admin.dynamic-content.index', $contentType)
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

        $fields = $contentType->contentTypeFields()->orderBy('order')->get();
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

        return Inertia::render('Admin/DynamicContent/Show', [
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
                    'id' => $field->id,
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

        $fields = $contentType->contentTypeFields()->orderBy('order')->get();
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
                    'id' => $field->id,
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

        return Inertia::render('Admin/DynamicContent/Edit', $data);
    }

    /**
     * Update the specified entry.
     */
    public function update(Request $request, ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        
        if (!$entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields;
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

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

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
            $entryData['seo_settings'] = $seo_settings;
            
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

            return redirect()->route('admin.dynamic-content.show', [$contentType, $id])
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

            return redirect()->route('admin.dynamic-content.index', $contentType)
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
            return redirect()->route('admin.dynamic-content.index', [$contentType, 'tab' => $tab])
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
                        $contentType->updateEntry($entryId, [
                            'status' => 'published',
                            'published_at' => now(),
                            'published_by' => Auth::id(),
                        ]);
                        break;

                    case 'unpublish':
                        $contentType->updateEntry($entryId, [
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
            return redirect()->route('admin.dynamic-content.index', $contentType)
                ->with('error', 'Failed to duplicate entry: ' . $e->getMessage());
        }
        return redirect()->route('admin.dynamic-content.index', $contentType)
            ->with('success', 'Entry duplicated successfully!');
    }

    /**
     * Save page builder data for dynamic content.
     */
    public function savePageBuilder(Request $request, ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        if (!$entry) {
            abort(404, 'Entry not found');
        }
        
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
                    'model_type' => $contentType->model_class ?? 'App\Models\DynamicContent',
                    'model_id' => $entry->id,
                    'title' => $entry->title ?? $entry->name ?? 'Dynamic Content',
                    'slug' => $entry->slug ?? '',
                    'content' => $elements,
                    'settings' => [],
                    'status' => 'draft',
                    'created_by' => Auth::id(),
                    'updated_by' => Auth::id(),
                ]
            );

            return response()->json([
                'success' => true,
                'message' => 'Dynamic content builder data saved successfully',
                'data' => $pageBuilderData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error saving dynamic content builder data: ' . $e->getMessage()
            ], 500);
        }
    }
}
