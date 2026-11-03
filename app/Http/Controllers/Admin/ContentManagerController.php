<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ManagesSharedEntries;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ContentType;
use App\Models\ContentTypeField;
use App\Models\Language;
use App\Models\Tag;
use App\Models\TranslatableContent;
use App\PageBuilder\Models\PageBuilderData;
use App\Services\ContentManagerArticleDiscoveryResolver;
use App\Services\ContentManagerFrontendPresenter;
use App\Services\ContentManagerNeighborResolver;
use App\Services\ContentManagerPublicChatPolicy;
use App\Services\EntryPublishing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ContentManagerController extends Controller
{
    use ManagesSharedEntries;

    /**
     * Stop with 403 unless the current user may do this (rules in ContentEntryPolicy).
     */
    /**
     * Only the content types allocated to the current user (module allocation; everyone else sees all).
     */
    private function allocatedTypes(\Illuminate\Database\Eloquent\Builder $query): \Illuminate\Database\Eloquent\Builder
    {
        $typeIds = app(\App\Services\Access\AccessService::class)->contentTypeIds(Auth::user());

        return $typeIds === null ? $query : $query->whereIn('id', $typeIds);
    }

    private function authorizeContent(string $ability, ContentType $contentType, mixed ...$arguments): void
    {
        Gate::authorize("entry.{$ability}", [$contentType, ...$arguments]);
    }

    /**
     * What the current user may do in this collection, for showing or hiding actions in the UI.
     *
     * @return array<string, bool>
     */
    private function contentAbilities(ContentType $contentType, ?object $entry = null): array
    {
        return [
            'create' => Gate::allows('entry.create', [$contentType]),
            'publish' => Gate::allows('entry.publish', [$contentType]),
            'update' => $entry ? Gate::allows('entry.update', [$contentType, $entry]) : false,
            'delete' => $entry ? Gate::allows('entry.delete', [$contentType, $entry]) : false,
            'forceDelete' => Gate::allows('entry.forceDelete', [$contentType]),
        ];
    }

    /**
     * Show the Content Manager main page (all content types, not per content type)
     */
    public function index(Request $request, ContentType $contentType)
    {
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');

        // Separate queries for collection and single types
        $collectionQuery = $this->allocatedTypes(ContentType::with(['createdBy', 'updatedBy'])
            ->where('kind', 'collection')
            ->whereNull('deleted_at'));
        $singleQuery = $this->allocatedTypes(ContentType::with(['createdBy', 'updatedBy'])
            ->where('kind', 'single')
            ->whereNull('deleted_at'));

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
                if ($this->usesSharedEntries()) {
                    $contentType->entries_count = $this->sharedEntriesCount($contentType);
                } elseif (Schema::hasTable($contentType->table_name)) {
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
        usort($mergedData, function ($a, $b) {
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
            $data['categories'] = Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'parent_id' => $category->parent_id,
                ];
            });
        }

        if ($contentType->supportsTags()) {
            $data['tags'] = Tag::orderBy('name')->get()->map(function ($tag) {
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
        if (! isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:'.$contentType->table_name.',slug';
            }
        }

        // Add categories and tags validation
        if ($contentType->supportsCategories()) {
            $rules['category_ids'] = 'nullable|array';
            $rules['category_ids.*'] = 'integer|exists:categories,id';
        }

        if ($contentType->supportsTags()) {
            $rules['tag_ids'] = 'nullable|array';
            $rules['tag_ids.*'] = 'integer|exists:tags,id';
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && ! empty($data['title'])) {
            $data['slug'] = Str::slug($data['title']);

            // Ensure slug uniqueness only if table_name exists
            if (! empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->exists()) {
                    $data['slug'] = $baseSlug.'-'.$counter;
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

        // Extract manual published_at override before it gets into generic data
        $manualPublishedAt = $request->input('published_at');
        unset($data['published_at']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['created_by'] = Auth::id();
            $entryData['updated_by'] = Auth::id();

            if ($manualPublishedAt) {
                // Manual override always wins
                $entryData['published_at'] = $manualPublishedAt;
                $entryData['published_by'] = Auth::id();
            } elseif ($status === 'published') {
                // Auto-set only on first publish (never overwrite existing date)
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            }

            // Create the entry
            $entryId = $contentType->createEntry($entryData);

            DB::commit();

            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('success', ucfirst($contentType->singular_name).' created successfully!');

        } catch (\Exception $e) {
            DB::rollBack();

            return back()->withErrors([
                'error' => $this->failureMessage('Failed to create entry.', $e),
            ])->withInput();
        }
    }

    /**
     * Display the specified entry.
     */
    public function show(ContentType $contentType, $id): Response
    {
        $entry = $contentType->getEntry($id);

        if (! $entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        $entryArr = (array) $entry;
        // Populate SEO fields from seo_settings if present
        if (! empty($entryArr['seo_settings'])) {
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

        if (! $entry) {
            abort(404, 'Entry not found');
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get();
        $entryArr = (array) $entry;
        // Populate SEO fields from seo_settings if present
        if (! empty($entryArr['seo_settings'])) {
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
            $data['categories'] = Category::orderBy('name')->get()->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'parent_id' => $category->parent_id,
                ];
            });
        }

        if ($contentType->supportsTags()) {
            $data['tags'] = Tag::orderBy('name')->get()->map(function ($tag) {
                return [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ];
            });
        }

        $data = array_merge($data, $this->buildContentManagerEditTranslationProps($contentType, $id));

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

        if (! $entry) {
            abort(404, 'Entry not found');
        }

        // Build validation rules from fields
        foreach ($fields as $field) {
            $validationRules = $field->getValidationRules();

            // For unique fields, exclude current entry from validation
            if ($field->is_unique) {
                $validationRules = array_map(function ($rule) use ($id, $field) {
                    if (str_starts_with($rule, 'unique:')) {
                        // Laravel unique rule format: unique:table,column,except,idColumn
                        // We exclude the current row by its primary key (id).
                        return $rule.','.$id.',id';
                    }

                    return $rule;
                }, $validationRules);
            }

            $rules[$field->api_id] = $validationRules;
        }

        // Add slug validation if not already present
        if (! isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:'.$contentType->table_name.',slug,'.$id.',id';
            }
        }

        // Add categories and tags validation
        if ($contentType->supportsCategories()) {
            $rules['category_ids'] = 'nullable|array';
            $rules['category_ids.*'] = 'integer|exists:categories,id';
        }

        if ($contentType->supportsTags()) {
            $rules['tag_ids'] = 'nullable|array';
            $rules['tag_ids.*'] = 'integer|exists:tags,id';
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && ! empty($data['title'])) {
            $data['slug'] = Str::slug($data['title']);

            // Ensure slug uniqueness only if table_name exists
            if (! empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->where('id', '!=', $id)->exists()) {
                    $data['slug'] = $baseSlug.'-'.$counter;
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

        // Extract manual published_at override (never let it pass through generic data)
        $manualPublishedAt = $request->input('published_at');
        unset($data['published_at']);

        try {
            DB::beginTransaction();

            // Prepare entry data
            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['updated_by'] = Auth::id();
            $entryData['updated_at'] = now();

            if ($manualPublishedAt) {
                // Explicit manual override always wins
                $entryData['published_at'] = $manualPublishedAt;
                $entryData['published_by'] = Auth::id();
            } elseif ($status === 'published' && empty($entry->published_at)) {
                // Auto-set only the FIRST time a post is published — never overwrite
                $entryData['published_at'] = now();
                $entryData['published_by'] = Auth::id();
            }
            // When going back to draft: published_at is intentionally preserved

            // Update the entry
            $contentType->updateEntry($id, $entryData);

            $this->syncContentManagerEntryTranslations(
                $contentType,
                (int) $id,
                $request->input('locale_translations'),
                $fields,
                $this->resolveDefaultFrontendLanguageCode()
            );

            DB::commit();

            return redirect()->route('admin.content-manager.show', [$contentType, $id])
                ->with('success', ucfirst($contentType->singular_name).' updated successfully!');

        } catch (\Exception $e) {
            DB::rollBack();

            return back()->withErrors([
                'error' => $this->failureMessage('Failed to update entry.', $e),
            ])->withInput();
        }
    }

    /**
     * Remove the specified entry.
     */
    public function destroy(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);

        if (! $entry) {
            abort(404, 'Entry not found');
        }

        try {
            if (isset($entry->deleted_at) && $entry->deleted_at) {
                // Permanently delete if already trashed
                $contentType->forceDeleteEntry($id);
                $msg = ucfirst($contentType->singular_name).' permanently deleted!';
            } else {
                // Soft delete (move to trash)
                $contentType->deleteEntry($id);
                $msg = ucfirst($contentType->singular_name).' moved to trash!';
            }

            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('success', $msg);

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => $this->failureMessage('Failed to delete entry.', $e),
            ]);
        }
    }

    /**
     * Restore a trashed entry.
     */
    public function restore(ContentType $contentType, $id, Request $request)
    {
        $entry = $contentType->getEntry($id);
        if (! $entry) {
            abort(404, 'Entry not found');
        }
        try {
            $contentType->restoreEntry($id);
            // Preserve the tab if provided, default to 'published'
            $tab = $request->get('tab', 'published');

            return redirect()->route('admin.content-manager.index', [$contentType, 'tab' => $tab])
                ->with('success', ucfirst($contentType->singular_name).' restored successfully!');
        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => $this->failureMessage('Failed to restore entry.', $e),
            ]);
        }
    }

    /**
     * Toggle the published status of an entry.
     */
    public function togglePublished(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);

        if (! $entry) {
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

        return back()->with('success', ucfirst($contentType->singular_name)." {$status} successfully!");
    }

    /**
     * Bulk actions for entries.
     */
    public function bulkAction(Request $request, ContentType $contentType)
    {
        $validator = Validator::make($request->all(), [
            'action' => 'required|in:publish,unpublish,delete,duplicate',
            'entries' => 'required|array|min:1',
            'entries.*' => 'integer|exists:'.$contentType->table_name.',id',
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
                                $data['slug'] = $data['slug'].'-copy-'.time().'-'.rand(1000, 9999);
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
                'error' => $this->failureMessage('Failed to perform bulk action.', $e),
            ]);
        }
    }

    /**
     * Duplicate an entry.
     */
    public function duplicate(ContentType $contentType, $id)
    {
        $entry = $contentType->getEntry($id);
        if (! $entry) {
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
            $data['slug'] = $data['slug'].'-copy-'.time();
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
            \Log::error('Duplicate failed: '.$e->getMessage(), ['exception' => $e]);

            return redirect()->route('admin.content-manager.index', $contentType)
                ->with('error', $this->failureMessage('Failed to duplicate entry.', $e));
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
        if (! $entry) {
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
        $this->authorizeContent('manageTaxonomy', $contentType, 'view', 'categories');

        if (! $contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomyIndex($contentType, 'category');
        }

        // Get categories with hierarchical structure
        $categories = Category::with('children', 'parent')
            ->where('content_type', $contentType->api_id)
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
            'flatCategories' => Category::where('content_type', $contentType->api_id)->orderBy('name')->get()->map(function ($category) {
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
    public function createCategory(ContentType $contentType): \Illuminate\Http\RedirectResponse
    {
        // Adding and editing happen on the categories list itself.
        return redirect()->route('admin.content-manager.categories.index', $contentType->api_id);
    }

    /**
     * Store a newly created category.
     */
    public function storeCategory(Request $request, ContentType $contentType)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'create', 'categories');

        if (! $contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomySave($request, $contentType, 'category');
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $category = Category::create([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
            'content_type' => $contentType->api_id,
        ]);

        return redirect()->route('admin.content-manager.categories.index', $contentType)
            ->with('success', 'Category created successfully.');
    }

    /**
     * Show the form for editing a category.
     */
    public function editCategory(ContentType $contentType, string $category): \Illuminate\Http\RedirectResponse
    {
        // Adding and editing happen on the categories list itself.
        return redirect()->route('admin.content-manager.categories.index', $contentType->api_id);
    }

    /**
     * Update the specified category.
     */
    public function updateCategory(Request $request, ContentType $contentType, string $category)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'edit', 'categories');

        if (! $contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomySave($request, $contentType, 'category', $this->sharedTerm($contentType, 'category', $category));
        }
        $category = Category::findOrFail($category);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug,'.$category->id,
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $category->update([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: Str::slug($request->input('name')),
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
    public function destroyCategory(ContentType $contentType, string $category)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'delete', 'categories');

        if (! $contentType->supportsCategories()) {
            abort(404, 'This content type does not support categories.');
        }

        if ($this->usesSharedEntries()) {
            $this->sharedTerm($contentType, 'category', $category)->delete();

            return redirect()->route('admin.content-manager.categories.index', $contentType)
                ->with('success', 'Category deleted successfully.');
        }
        $category = Category::findOrFail($category);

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
        $this->authorizeContent('manageTaxonomy', $contentType, 'view', 'tags');

        if (! $contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomyIndex($contentType, 'tag');
        }

        // Get tags with hierarchical structure
        $tags = Tag::with('children', 'parent')
            ->where('content_type', $contentType->api_id)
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
            'flatTags' => Tag::where('content_type', $contentType->api_id)->orderBy('name')->get()->map(function ($tag) {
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
    public function createTag(ContentType $contentType): \Illuminate\Http\RedirectResponse
    {
        // Adding and editing happen on the tags list itself.
        return redirect()->route('admin.content-manager.tags.index', $contentType->api_id);
    }

    /**
     * Store a newly created tag.
     */
    public function storeTag(Request $request, ContentType $contentType)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'create', 'tags');

        if (! $contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomySave($request, $contentType, 'tag');
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:tags,slug',
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:tags,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $tag = Tag::create([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: Str::slug($request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => $request->input('order', 0),
            'content_type' => $contentType->api_id,
        ]);

        return redirect()->route('admin.content-manager.tags.index', $contentType)
            ->with('success', 'Tag created successfully.');
    }

    /**
     * Show the form for editing a tag.
     */
    public function editTag(ContentType $contentType, string $tag): \Illuminate\Http\RedirectResponse
    {
        // Adding and editing happen on the tags list itself.
        return redirect()->route('admin.content-manager.tags.index', $contentType->api_id);
    }

    /**
     * Update the specified tag.
     */
    public function updateTag(Request $request, ContentType $contentType, string $tag)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'edit', 'tags');

        if (! $contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        if ($this->usesSharedEntries()) {
            return $this->sharedTaxonomySave($request, $contentType, 'tag', $this->sharedTerm($contentType, 'tag', $tag));
        }
        $tag = Tag::findOrFail($tag);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:tags,slug,'.$tag->id,
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:tags,id',
            'order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $tag->update([
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: Str::slug($request->input('name')),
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
    public function destroyTag(ContentType $contentType, string $tag)
    {
        $this->authorizeContent('manageTaxonomy', $contentType, 'delete', 'tags');

        if (! $contentType->supportsTags()) {
            abort(404, 'This content type does not support tags.');
        }

        if ($this->usesSharedEntries()) {
            $this->sharedTerm($contentType, 'tag', $tag)->delete();

            return redirect()->route('admin.content-manager.tags.index', $contentType)
                ->with('success', 'Tag deleted successfully.');
        }
        $tag = Tag::findOrFail($tag);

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
        if ($this->usesSharedEntries()) {
            return $this->sharedCollectionIndex($request, $contentType, $contentTypes);
        }

        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $categorySlug = $request->get('category');
        $tagSlug = $request->get('tag');
        $tab = $request->get('tab', 'all');

        $query = DB::table($contentType->table_name.' as e')
            ->leftJoin('users as created_user', 'e.created_by', '=', 'created_user.id')
            ->leftJoin('users as updated_user', 'e.updated_by', '=', 'updated_user.id')
            ->leftJoin('users as published_user', 'e.published_by', '=', 'published_user.id')
            ->select(
                'e.*',
                'created_user.name as created_by_name',
                'updated_user.name as updated_by_name',
                'published_user.name as published_by_name'
            );

        // Apply category filter
        if ($categorySlug && $contentType->supportsCategories()) {
            $query->join('content_categories as cc', 'e.id', '=', 'cc.categorizable_id')
                ->join('categories as c', 'cc.category_id', '=', 'c.id')
                ->where('cc.content_type', $api_id)
                ->where('c.slug', $categorySlug);
        }

        // Apply tag filter
        if ($tagSlug && $contentType->supportsTags()) {
            $query->join('content_tags as ct', 'e.id', '=', 'ct.taggable_id')
                ->join('tags as t', 'ct.tag_id', '=', 't.id')
                ->where('ct.content_type', $api_id)
                ->where('t.slug', $tagSlug);
        }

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
                    $q->orWhere('e.'.$field, 'LIKE', "%{$search}%");
                }
            });
        }

        $entries = $query->orderByDesc('e.created_at')->paginate($perPage)->withQueryString();

        $entryIds = $entries->pluck('id')->toArray();
        $categoriesByEntry = [];
        $tagsByEntry = [];

        if (! empty($entryIds)) {
            if ($contentType->supportsCategories()) {
                $cats = DB::table('content_categories')
                    ->join('categories', 'content_categories.category_id', '=', 'categories.id')
                    ->where('content_categories.content_type', $api_id)
                    ->whereIn('content_categories.categorizable_id', $entryIds)
                    ->select('content_categories.categorizable_id as entry_id', 'categories.id', 'categories.name', 'categories.slug')
                    ->get();

                foreach ($cats as $cat) {
                    $categoriesByEntry[$cat->entry_id][] = [
                        'id' => $cat->id,
                        'name' => $cat->name,
                        'slug' => $cat->slug,
                    ];
                }
            }

            if ($contentType->supportsTags()) {
                $tgs = DB::table('content_tags')
                    ->join('tags', 'content_tags.tag_id', '=', 'tags.id')
                    ->where('content_tags.content_type', $api_id)
                    ->whereIn('content_tags.taggable_id', $entryIds)
                    ->select('content_tags.taggable_id as entry_id', 'tags.id', 'tags.name', 'tags.slug')
                    ->get();

                foreach ($tgs as $tg) {
                    $tagsByEntry[$tg->entry_id][] = [
                        'id' => $tg->id,
                        'name' => $tg->name,
                        'slug' => $tg->slug,
                    ];
                }
            }
        }

        // Get tab counts
        $allCount = DB::table($contentType->table_name)->whereNull('deleted_at')->count();
        $publishedCount = DB::table($contentType->table_name)->whereNull('deleted_at')->where('status', 'published')->count();
        $draftsCount = DB::table($contentType->table_name)->whereNull('deleted_at')->where('status', 'draft')->count();
        $trashCount = DB::table($contentType->table_name)->whereNotNull('deleted_at')->count();

        return Inertia::render('Admin/ContentManager/IndexCMS', [
            'abilities' => $this->contentAbilities($contentType),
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
                'supports_categories' => (bool) $contentType->supports_categories,
                'supports_tags' => (bool) $contentType->supports_tags,
                'collection_settings' => [
                    'allow_comments' => (bool) data_get($contentType->collection_settings, 'allow_comments', true),
                ],
            ],
            'entries' => $entries->getCollection()->map(function ($entry) use ($categoriesByEntry, $tagsByEntry, $contentType) {
                $entryArr = (array) $entry;
                $entryArr['categories'] = $categoriesByEntry[$entry->id] ?? [];
                $entryArr['tags'] = $tagsByEntry[$entry->id] ?? [];
                // Per-entry rights, so the list only offers what the server allows (0.5.6).
                $entryArr['can'] = [
                    'update' => Gate::allows('entry.update', [$contentType, $entry]),
                    'delete' => Gate::allows('entry.delete', [$contentType, $entry]),
                ];

                return $entryArr;
            }),
            'pagination' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
                'links' => $entries->toArray()['links'],
            ],
            'search' => $search,
            'category' => $categorySlug,
            'tag' => $tagSlug,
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
        $this->authorizeContent('create', $contentType);
        if ($this->usesSharedEntries()) {
            return $this->sharedCollectionCreate($contentType);
        }
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();

        $categories = [];
        if ($contentType->supportsCategories()) {
            $categories = Category::where('content_type', $api_id)->get();
        }
        $tags = [];
        if ($contentType->supportsTags()) {
            $tags = Tag::where('content_type', $api_id)->get();
        }

        return Inertia::render('Admin/ContentManager/Create', [
            'contentType' => $contentType,
            'fields' => $fields,
            'container_settings' => $contentType->container_settings ?? [],
            'categories' => $categories,
            'tags' => $tags,
            'abilities' => $this->contentAbilities($contentType),
        ]);
    }

    /**
     * Create a minimal draft row and send the editor to the edit screen (matches multilingual Edit UX).
     */
    public function collectionQuickStore(Request $request, string $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        $this->authorizeContent('create', $contentType);
        if ($this->usesSharedEntries()) {
            return $this->sharedQuickStore($contentType);
        }

        if (! Schema::hasTable($contentType->table_name)) {
            return back()->withErrors(['error' => 'Content table does not exist yet for this type.']);
        }

        $fields = $contentType->contentTypeFields()->orderBy('order')->get();

        $slug = 'draft-'.Str::lower((string) Str::ulid());
        while (DB::table($contentType->table_name)->where('slug', $slug)->exists()) {
            $slug = 'draft-'.Str::lower((string) Str::ulid());
        }

        $row = [
            'slug' => $slug,
            'status' => 'draft',
        ];

        foreach ($fields as $field) {
            if ($field->api_id === 'slug') {
                continue;
            }
            $row[$field->api_id] = $this->quickCreateDefaultForField($field);
        }

        $titleForSeo = '';
        if (isset($row['title']) && is_string($row['title'])) {
            $titleForSeo = $row['title'];
        } elseif (isset($row['name']) && is_string($row['name'])) {
            $titleForSeo = $row['name'];
        }

        $row['seo_settings'] = json_encode([
            'meta_title' => $titleForSeo,
            'meta_description' => '',
            'meta_keywords' => '',
        ]);
        $row['created_by'] = Auth::id();
        $row['updated_by'] = Auth::id();
        $row['created_at'] = now();
        $row['updated_at'] = now();
        $row['published_at'] = null;
        $row['published_by'] = null;

        if (Schema::hasColumn($contentType->table_name, 'is_featured')) {
            $row['is_featured'] = false;
        }

        $columns = array_flip(Schema::getColumnListing($contentType->table_name));
        $row = array_intersect_key($row, $columns);

        try {
            $entryId = DB::table($contentType->table_name)->insertGetId($row);
        } catch (\Throwable $e) {
            return back()->withErrors([
                'error' => $this->failureMessage('Could not create a draft automatically. Use the full create form or check required relations.', $e),
            ]);
        }

        return redirect()
            ->route('admin.content-manager.collection.edit', [$api_id, $entryId])
            ->with('success', ucfirst($contentType->singular_name).' draft created — you can edit all languages here.');
    }

    /**
     * Default DB value for one field when quick-creating a draft.
     */
    protected function quickCreateDefaultForField(ContentTypeField $field): mixed
    {
        $optionalValue = match ($field->type) {
            'boolean' => false,
            default => null,
        };

        if (! $field->is_required) {
            return $optionalValue;
        }

        return match ($field->type) {
            'boolean' => false,
            'number', 'integer' => (int) ($field->options['min'] ?? 0),
            'decimal', 'float' => (string) ($field->options['min'] ?? '0.00'),
            'date' => now()->toDateString(),
            'datetime' => now()->toDateTimeString(),
            'time' => '00:00',
            'email' => 'draft@example.com',
            'url' => 'https://example.com',
            'json' => '{}',
            'enumeration' => $field->options['values'][0] ?? 'active',
            'relation' => $this->quickCreateRelationPlaceholder($field),
            'media', 'image' => '',
            default => $this->quickCreateTextPlaceholder($field),
        };
    }

    protected function quickCreateTextPlaceholder(ContentTypeField $field): string
    {
        $isLong = in_array($field->type, ['textarea', 'longtext', 'richtext', 'markdown'], true);

        $base = match ($field->api_id) {
            'title', 'name', 'heading', 'subject' => __('Untitled'),
            default => $isLong ? '' : '—',
        };

        if ($isLong && $base === '') {
            $base = '<p></p>';
        }

        $min = isset($field->options['min_length']) ? (int) $field->options['min_length'] : 0;
        if ($min > 0 && strlen($base) < $min) {
            $base = str_pad($base, $min, '—');
        }

        return $base;
    }

    protected function quickCreateRelationPlaceholder(ContentTypeField $field): ?int
    {
        $target = $field->options['target_table'] ?? null;
        if ($target && Schema::hasTable($target)) {
            $id = DB::table($target)->orderBy('id')->value('id');
            if ($id !== null) {
                return (int) $id;
            }
        }

        return null;
    }

    /**
     * Store a newly created collection entry.
     */
    public function collectionStore(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        $this->authorizeContent('create', $contentType);
        if ($this->usesSharedEntries()) {
            return $this->sharedStore($request, $contentType);
        }

        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = ['status' => 'required|in:draft,published,archived', 'published_at' => 'nullable|date'];

        // Build validation rules from fields
        foreach ($fields as $field) {
            $rules[$field->api_id] = $field->getValidationRules();
        }

        // Add slug validation if not already present
        if (! isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:'.$contentType->table_name.',slug';
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];

        // Without publish rights, a new entry is always saved as a draft for an editor to publish.
        $savedAsDraft = $status === 'published' && Gate::denies('entry.publish', [$contentType]);
        if ($savedAsDraft) {
            $status = 'draft';
        }
        unset($data['status']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && ! empty($data['title'])) {
            $data['slug'] = Str::slug($data['title']);

            // Ensure slug uniqueness only if table_name exists
            if (! empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->exists()) {
                    $data['slug'] = $baseSlug.'-'.$counter;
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
            $categoryIds = $request->input('category_ids', []);
            $tagIds = $request->input('tag_ids', []);
            unset($data['category_ids'], $data['tag_ids']);

            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['created_by'] = Auth::id();
            $entryData['updated_by'] = Auth::id();
            $entryData['created_at'] = now();
            $entryData['updated_at'] = now();

            // Normalize structured payloads before insert (JSON / Gallery fields may arrive as arrays/objects)
            foreach ($fields as $field) {
                if (! array_key_exists($field->api_id, $entryData)) {
                    continue;
                }
                if (in_array($field->type, ['json', 'gallery'], true) && ! is_null($entryData[$field->api_id]) && ! is_string($entryData[$field->api_id])) {
                    $entryData[$field->api_id] = json_encode($entryData[$field->api_id]);
                }
            }

            // Publication dates (EntryPublishing); only publishers may choose the date.
            unset($entryData['published_at']);
            $entryData = array_merge($entryData, app(EntryPublishing::class)->columnsFor(
                null,
                $status,
                Gate::allows('entry.publish', [$contentType]) ? $request->input('published_at') : null,
                $contentType->table_name,
                Auth::id(),
            ));

            // Create the entry
            $entryId = DB::table($contentType->table_name)->insertGetId($entryData);

            // Sync Categories
            if (! empty($categoryIds)) {
                foreach ($categoryIds as $catId) {
                    DB::table('content_categories')->insert([
                        'category_id' => $catId,
                        'categorizable_type' => 'App\Models\ContentManager',
                        'categorizable_id' => $entryId,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Sync Tags
            if (! empty($tagIds)) {
                foreach ($tagIds as $tagId) {
                    DB::table('content_tags')->insert([
                        'tag_id' => $tagId,
                        'taggable_type' => 'App\Models\ContentManager',
                        'taggable_id' => $entryId,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Translations sent with the first save are kept, as on update (M-11).
            $this->syncContentManagerEntryTranslations(
                $contentType,
                (int) $entryId,
                $request->input('locale_translations'),
                $fields,
                $this->resolveDefaultFrontendLanguageCode()
            );

            DB::commit();

            return redirect()->route('admin.content-manager.collection.index', $api_id)
                ->with('success', ucfirst($contentType->singular_name).($savedAsDraft
                    ? ' saved as a draft. An editor needs to publish it.'
                    : ' created successfully!'));

        } catch (\Exception $e) {
            DB::rollBack();

            return back()->withErrors([
                'error' => $this->failureMessage('Failed to create entry.', $e),
            ])->withInput();
        }
    }

    /**
     * Display the specified collection entry.
     */
    public function collectionShow(Request $request, $api_id, $id): Response
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedShow($contentType, $id);
        }

        // Get entry with user names using joins
        $entry = DB::table($contentType->table_name.' as e')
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

        if (! $entry) {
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
        if ($this->usesSharedEntries()) {
            return $this->sharedEdit($contentType, $id);
        }

        // Get entry with user names using joins
        $entry = DB::table($contentType->table_name.' as e')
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

        $categories = [];
        $selectedCategoryIds = [];
        if ($contentType->supportsCategories()) {
            $categories = Category::where('content_type', $api_id)->get();
            $selectedCategoryIds = DB::table('content_categories')
                ->where('categorizable_type', 'App\Models\ContentManager')
                ->where('categorizable_id', $id)
                ->where('content_type', $api_id)
                ->pluck('category_id')
                ->toArray();
        }

        $tags = [];
        $selectedTagIds = [];
        if ($contentType->supportsTags()) {
            $tags = Tag::where('content_type', $api_id)->get();
            $selectedTagIds = DB::table('content_tags')
                ->where('taggable_type', 'App\Models\ContentManager')
                ->where('taggable_id', $id)
                ->where('content_type', $api_id)
                ->pluck('tag_id')
                ->toArray();
        }

        if (! $entry) {
            abort(404);
        }

        $this->authorizeContent('update', $contentType, $entry);

        return Inertia::render('Admin/ContentManager/Edit', array_merge([
            'contentType' => $contentType,
            'entry' => (array) $entry,
            'abilities' => $this->contentAbilities($contentType, $entry),
            'fields' => $fields,
            'container_settings' => $contentType->container_settings ?? [],
            'categories' => $categories,
            'tags' => $tags,
            'selectedCategoryIds' => $selectedCategoryIds,
            'selectedTagIds' => $selectedTagIds,
            'collection_allow_comments' => (bool) data_get($contentType->collection_settings, 'allow_comments', true),
            'entry_supports_comments_override' => Schema::hasColumn($contentType->table_name, 'comments_override'),
        ], $this->buildContentManagerEditTranslationProps($contentType, $id)));
    }

    /**
     * Update the specified collection entry.
     */
    public function collectionUpdate(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedUpdate($request, $contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id);
        if (! $entry) {
            abort(404, 'Entry not found');
        }

        $this->authorizeContent('update', $contentType, $entry);

        $fields = $contentType->contentTypeFields()->with('contentType')->get();
        $rules = [
            'status' => 'required|in:draft,published,archived',
            'published_at' => 'nullable|date',
            'comments_override' => 'nullable|string|in:inherit,show,hide',
        ];

        // Build validation rules from fields
        foreach ($fields as $field) {
            $validationRules = $field->getValidationRules();

            // For unique fields, exclude current entry from validation
            if ($field->is_unique) {
                $validationRules = array_map(function ($rule) use ($id, $field) {
                    if (str_starts_with($rule, 'unique:')) {
                        // Laravel unique rule format: unique:table,column,except,idColumn
                        // Exclude the current row by its primary key (id).
                        return $rule.','.$id.',id';
                    }

                    return $rule;
                }, $validationRules);
            }

            $rules[$field->api_id] = $validationRules;
        }

        // Add slug validation if not already present
        if (! isset($rules['slug'])) {
            if (empty($contentType->table_name)) {
                // If table_name is empty, skip slug validation or use a fallback
                $rules['slug'] = 'nullable|string|max:255';
            } else {
                $rules['slug'] = 'nullable|string|max:255|unique:'.$contentType->table_name.',slug,'.$id.',id';
            }
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $data = $validator->validated();
        $status = $data['status'];
        unset($data['status']);

        // Without publish rights the entry keeps its current status (and publish date).
        $statusKept = $status !== $entry->status && Gate::denies('entry.publish', [$contentType]);
        if ($statusKept) {
            $status = $entry->status;
        }

        $commentsOverrideInput = $data['comments_override'] ?? 'inherit';
        unset($data['comments_override']);

        // Handle slug generation if not provided
        if (empty($data['slug']) && ! empty($data['title'])) {
            $data['slug'] = Str::slug($data['title']);

            // Ensure slug uniqueness only if table_name exists
            if (! empty($contentType->table_name)) {
                $baseSlug = $data['slug'];
                $counter = 1;
                while (DB::table($contentType->table_name)->where('slug', $data['slug'])->where('id', '!=', $id)->exists()) {
                    $data['slug'] = $baseSlug.'-'.$counter;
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
            $categoryIds = $request->input('category_ids', []);
            $tagIds = $request->input('tag_ids', []);
            unset($data['category_ids'], $data['tag_ids']);

            $entryData = $data;
            $entryData['status'] = $status;
            $entryData['seo_settings'] = json_encode($seo_settings);
            $entryData['updated_by'] = Auth::id();
            $entryData['updated_at'] = now();

            // Normalize structured payloads before DB update (JSON / Gallery fields may arrive as arrays/objects)
            foreach ($fields as $field) {
                if (! array_key_exists($field->api_id, $entryData)) {
                    continue;
                }
                if (in_array($field->type, ['json', 'gallery'], true) && ! is_null($entryData[$field->api_id]) && ! is_string($entryData[$field->api_id])) {
                    $entryData[$field->api_id] = json_encode($entryData[$field->api_id]);
                }
            }

            if (Schema::hasColumn($contentType->table_name, 'comments_override')) {
                $entryData['comments_override'] = $commentsOverrideInput === 'inherit' ? null : $commentsOverrideInput;
            }

            // Publication dates (EntryPublishing); only publishers may choose the date.
            unset($entryData['published_at']);
            $entryData = array_merge($entryData, app(EntryPublishing::class)->columnsFor(
                $entry,
                $status,
                Gate::allows('entry.publish', [$contentType]) ? $request->input('published_at') : null,
                $contentType->table_name,
                Auth::id(),
            ));

            // Update the entry
            DB::table($contentType->table_name)->where('id', $id)->update($entryData);

            $this->syncContentManagerEntryTranslations(
                $contentType,
                (int) $id,
                $request->input('locale_translations'),
                $fields,
                $this->resolveDefaultFrontendLanguageCode()
            );

            // Sync Categories
            DB::table('content_categories')
                ->where('categorizable_type', 'App\Models\ContentManager')
                ->where('categorizable_id', $id)
                ->where('content_type', $api_id)
                ->delete();

            if (! empty($categoryIds)) {
                foreach ($categoryIds as $catId) {
                    DB::table('content_categories')->insert([
                        'category_id' => $catId,
                        'categorizable_type' => 'App\Models\ContentManager',
                        'categorizable_id' => $id,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Sync Tags
            DB::table('content_tags')
                ->where('taggable_type', 'App\Models\ContentManager')
                ->where('taggable_id', $id)
                ->where('content_type', $api_id)
                ->delete();

            if (! empty($tagIds)) {
                foreach ($tagIds as $tagId) {
                    DB::table('content_tags')->insert([
                        'tag_id' => $tagId,
                        'taggable_type' => 'App\Models\ContentManager',
                        'taggable_id' => $id,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            DB::commit();

            return redirect()
                ->route('admin.content-manager.collection.edit', [$api_id, $id])
                ->with('success', ucfirst($contentType->singular_name).($statusKept
                    ? ' saved. Its status was left as '.$entry->status.' because only editors can publish or unpublish.'
                    : ' updated successfully!'));

        } catch (\Exception $e) {
            DB::rollBack();

            return back()->withErrors([
                'error' => $this->failureMessage('Failed to update entry.', $e),
            ])->withInput();
        }
    }

    /**
     * Remove the specified collection entry from storage.
     */
    public function collectionDestroy(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedDestroy($contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id);
        if (! $entry) {
            abort(404, 'Entry not found');
        }

        // A trashed entry is deleted for good on the second delete.
        $isTrashed = isset($entry->deleted_at) && $entry->deleted_at;
        $isTrashed
            ? $this->authorizeContent('forceDelete', $contentType)
            : $this->authorizeContent('delete', $contentType, $entry);

        try {
            if (isset($entry->deleted_at) && $entry->deleted_at) {
                // Permanently delete if already trashed
                DB::table($contentType->table_name)->where('id', $id)->delete();
                $msg = ucfirst($contentType->singular_name).' permanently deleted!';
            } else {
                // Soft delete (move to trash)
                DB::table($contentType->table_name)->where('id', $id)->update(['deleted_at' => now()]);
                $msg = ucfirst($contentType->singular_name).' moved to trash!';
            }

            return redirect()->route('admin.content-manager.collection.index', $api_id)
                ->with('success', $msg);

        } catch (\Exception $e) {
            return back()->withErrors([
                'error' => $this->failureMessage('Failed to delete entry.', $e),
            ]);
        }
    }

    /**
     * Toggle published status for collection entry.
     */
    public function collectionTogglePublished(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedTogglePublished($contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id);
        if (! $entry) {
            abort(404);
        }

        $this->authorizeContent('publish', $contentType);

        $newStatus = $entry->status === 'published' ? 'draft' : 'published';
        DB::table($contentType->table_name)->where('id', $id)->update(['status' => $newStatus]
            + app(EntryPublishing::class)->columnsFor($entry, $newStatus, null, $contentType->table_name, Auth::id()));

        return redirect()->back()->with('success', 'Status updated successfully.');
    }

    /**
     * Toggle featured status for collection entry.
     */
    public function collectionToggleFeatured(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedToggleFeatured($contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id);
        if (! $entry) {
            abort(404);
        }

        $this->authorizeContent('publish', $contentType);

        $newStatus = ! $entry->is_featured;
        DB::table($contentType->table_name)->where('id', $id)->update(['is_featured' => $newStatus]);

        return redirect()->back()->with('success', 'Featured status updated successfully.');
    }

    /**
     * Update whether the floating chat/comments widget is allowed by default for this collection (per-entry overrides still apply).
     */
    public function collectionPatchAllowComments(Request $request, string $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        $this->authorizeContent('manageCollection', $contentType);
        $validated = $request->validate([
            'allow_comments' => 'required|boolean',
        ]);
        $settings = $contentType->collection_settings ?? [];
        $settings['allow_comments'] = $validated['allow_comments'];
        $contentType->collection_settings = $settings;
        $contentType->save();

        return redirect()->back()->with('success', 'Comment widget default updated.');
    }

    /**
     * Bulk actions for collection entries.
     */
    public function collectionBulkAction(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedBulkAction($request, $contentType);
        }
        $action = $request->input('action');
        $entryIds = array_values(array_filter((array) $request->input('entries', []), 'is_numeric'));

        if (empty($entryIds)) {
            return redirect()->back()->with('error', 'No entries selected.');
        }

        // Every selected entry must be allowed, or nothing happens.
        $selected = DB::table($contentType->table_name)->whereIn('id', $entryIds)->get();
        match ($action) {
            'delete', 'restore' => $selected->each(fn ($entry) => $this->authorizeContent('delete', $contentType, $entry)),
            'publish', 'draft', 'archive' => $this->authorizeContent('publish', $contentType),
            'duplicate' => $this->authorizeContent('create', $contentType),
            'delete_permanently' => $this->authorizeContent('forceDelete', $contentType),
            default => abort(422, 'Unknown bulk action.'),
        };

        switch ($action) {
            case 'delete':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update(['deleted_at' => now()]);
                break;
            case 'restore':
                DB::table($contentType->table_name)->whereIn('id', $entryIds)->update(['deleted_at' => null]);
                break;
            case 'publish':
            case 'draft':
            case 'archive':
                // Each entry keeps its own publication dates (EntryPublishing).
                $newStatus = ['publish' => 'published', 'draft' => 'draft', 'archive' => 'archived'][$action];
                foreach ($selected as $entry) {
                    DB::table($contentType->table_name)->where('id', $entry->id)->update(['status' => $newStatus]
                        + app(EntryPublishing::class)->columnsFor($entry, $newStatus, null, $contentType->table_name, Auth::id()));
                }
                break;
            case 'duplicate':
                $entries = DB::table($contentType->table_name)
                    ->whereIn('id', $entryIds)
                    ->get();

                foreach ($entries as $entry) {
                    $data = (array) $entry;
                    unset($data['id'], $data['deleted_at']); // Remove the primary key

                    // Optionally, modify fields to indicate duplication
                    if (isset($data['title'])) {
                        $data['title'] .= ' (Copy)';
                    }
                    if (isset($data['slug'])) {
                        $data['slug'] .= '-copy-'.uniqid();
                    }

                    // A copy is a new draft owned by whoever made it.
                    $data = array_merge($data, array_intersect_key([
                        'status' => 'draft',
                        'published_at' => null,
                        'published_by' => null,
                        'is_featured' => false,
                        'view_count' => 0,
                        'created_by' => Auth::id(),
                        'updated_by' => Auth::id(),
                    ], $data));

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
    /**
     * Move an entry through the editorial workflow (shared entries only).
     */
    public function collectionTransition(Request $request, $api_id, $id)
    {
        abort_unless($this->usesSharedEntries(), 404);
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();

        return $this->sharedTransition($request, $contentType, $id);
    }

    /**
     * Revisions of an entry (shared entries only): compare one with the current version, or restore it.
     */
    public function collectionRevisionCompare($api_id, $id, $revision)
    {
        abort_unless($this->usesSharedEntries(), 404);

        return $this->sharedRevisionCompare(ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail(), $id, $revision);
    }

    public function collectionRevisionRestore($api_id, $id, $revision)
    {
        abort_unless($this->usesSharedEntries(), 404);

        return $this->sharedRevisionRestore(ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail(), $id, $revision);
    }

    public function collectionRestore(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedRestore($contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id) ?? abort(404, 'Entry not found');
        $this->authorizeContent('delete', $contentType, $entry);

        DB::table($contentType->table_name)->where('id', $id)->update(['deleted_at' => null]);

        return redirect()->back()->with('success', 'Entry restored successfully.');
    }

    /**
     * Duplicate the specified collection entry.
     */
    public function collectionDuplicate(Request $request, $api_id, $id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'collection')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedDuplicate($contentType, $id);
        }

        $entry = DB::table($contentType->table_name)->find($id);
        if (! $entry) {
            abort(404, 'Entry not found');
        }

        $this->authorizeContent('create', $contentType);

        try {
            // Duplicate logic here
            $newEntry = (array) $entry;
            unset($newEntry['id'], $newEntry['created_at'], $newEntry['updated_at'], $newEntry['deleted_at'],
                $newEntry['published_at'], $newEntry['published_by'], $newEntry['created_by'], $newEntry['updated_by']);

            // Remove slug if present (to avoid unique constraint)
            if (isset($newEntry['slug'])) {
                $newEntry['slug'] = $newEntry['slug'].'-copy-'.time().'-'.rand(1000, 9999);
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
            return redirect()->back()->with('error', $this->failureMessage('Failed to duplicate entry.', $e));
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
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'single')->firstOrFail();
        if ($this->usesSharedEntries()) {
            return $this->sharedSingleIndex($contentType);
        }
        $fields = $contentType->contentTypeFields()->orderBy('order')->get();
        $entry = DB::table($contentType->table_name)->first();

        $contentTypes = ContentType::orderBy('order')->orderBy('name')->get();

        $categories = [];
        $selectedCategoryIds = [];
        if ($contentType->supportsCategories()) {
            $categories = Category::where('content_type', $api_id)->get();
            if ($entry) {
                $selectedCategoryIds = DB::table('content_categories')
                    ->where('categorizable_type', 'App\Models\ContentManager')
                    ->where('categorizable_id', $entry->id)
                    ->where('content_type', $api_id)
                    ->pluck('category_id')
                    ->toArray();
            }
        }

        $tags = [];
        $selectedTagIds = [];
        if ($contentType->supportsTags()) {
            $tags = Tag::where('content_type', $api_id)->get();
            if ($entry) {
                $selectedTagIds = DB::table('content_tags')
                    ->where('taggable_type', 'App\Models\ContentManager')
                    ->where('taggable_id', $entry->id)
                    ->where('content_type', $api_id)
                    ->pluck('tag_id')
                    ->toArray();
            }
        }

        return Inertia::render('Admin/ContentManager/SingleIndex', [
            'contentType' => $contentType,
            'entry' => $entry ? (array) $entry : null,
            'fields' => $fields,
            'container_settings' => $contentType->container_settings ?? [],
            'contentTypes' => $contentTypes,
            'categories' => $categories,
            'tags' => $tags,
            'selectedCategoryIds' => $selectedCategoryIds,
            'selectedTagIds' => $selectedTagIds,
        ]);
    }

    /**
     * Update or create the single content type data.
     */
    public function singleUpdate(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->where('kind', 'single')->firstOrFail();
        $this->authorizeContent('updateSingle', $contentType);
        if ($this->usesSharedEntries()) {
            return $this->sharedSingleUpdate($request, $contentType);
        }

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
                $rules[] = 'unique:'.$contentType->table_name.','.$field->api_id;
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
            DB::beginTransaction();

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

            // Get taxonomy IDs
            $categoryIds = $request->input('category_ids', []);
            $tagIds = $request->input('tag_ids', []);

            if ($existingEntry) {
                // Update existing entry
                DB::table($contentType->table_name)
                    ->where('id', $existingEntry->id)
                    ->update($data);
                $id = $existingEntry->id;
                $message = 'Content updated successfully.';
            } else {
                // Create new entry
                $data['created_at'] = now();
                $data['created_by'] = Auth::id();
                $data['status'] = 'published'; // Default status for single types

                $id = DB::table($contentType->table_name)->insertGetId($data);
                $message = 'Content created successfully.';
            }

            // Sync Categories
            DB::table('content_categories')
                ->where('categorizable_type', 'App\Models\ContentManager')
                ->where('categorizable_id', $id)
                ->where('content_type', $api_id)
                ->delete();

            if (! empty($categoryIds)) {
                foreach ($categoryIds as $catId) {
                    DB::table('content_categories')->insert([
                        'category_id' => $catId,
                        'categorizable_type' => 'App\Models\ContentManager',
                        'categorizable_id' => $id,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Sync Tags
            DB::table('content_tags')
                ->where('taggable_type', 'App\Models\ContentManager')
                ->where('taggable_id', $id)
                ->where('content_type', $api_id)
                ->delete();

            if (! empty($tagIds)) {
                foreach ($tagIds as $tagId) {
                    DB::table('content_tags')->insert([
                        'tag_id' => $tagId,
                        'taggable_type' => 'App\Models\ContentManager',
                        'taggable_id' => $id,
                        'content_type' => $api_id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            DB::commit();

            return redirect()->route('admin.content-manager.single.index', $api_id)
                ->with('success', $message);

        } catch (\Exception $e) {
            DB::rollBack();

            return back()->withErrors(['error' => $this->failureMessage('Failed to save content.', $e)])->withInput();
        }
    }

    /**
     * Get all content types for sidebar without pagination.
     */
    public function sidebarData(): JsonResponse
    {
        // Single query to get all content types with their relationships
        $allContentTypes = $this->allocatedTypes(ContentType::with(['createdBy', 'updatedBy', 'contentTypeFields'])
            ->whereNull('deleted_at'))
            ->orderBy('order')
            ->orderBy('name')
            ->get();

        $transformType = function ($contentType) {
            try {
                if ($this->usesSharedEntries()) {
                    $contentType->entries_count = $this->sharedEntriesCount($contentType);
                } elseif (Schema::hasTable($contentType->table_name)) {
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
        if (! $contentType->is_frontend_enabled) {
            abort(404, 'This content type is not enabled for frontend display.');
        }

        // Check if content type has frontend slug
        $frontendSlug = $contentType->getFrontendSlug();

        // For collection types, get entry by slug
        // The old table or the shared entries shaped like it (EntryTable).
        $entry = app(\App\Services\Entries\EntryTable::class)->query($contentType)->where('slug', $slug)->first();

        if (! $entry) {
            abort(404, 'Entry not found.');
        }

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forContentManager($entry->id);

        $presenter = app(ContentManagerFrontendPresenter::class);
        $neighbors = app(ContentManagerNeighborResolver::class);
        $discovery = app(ContentManagerArticleDiscoveryResolver::class);
        $chatPolicy = app(ContentManagerPublicChatPolicy::class);

        // Directly render the frontend view with preview data
        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $presenter->presentEntry($contentType, $entry),
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => true,
            'neighborEntries' => $neighbors->resolve($contentType, $entry),
            'articleDiscovery' => $discovery->resolve($contentType, $entry),
            'chatWidgetSuppressed' => ! $chatPolicy->shouldShowWidgetForEntry($contentType, $entry),
        ]);
    }

    /**
     * Preview a single content type entry (maintains admin session)
     */
    public function singlePreview(Request $request, $api_id)
    {
        $contentType = ContentType::where('api_id', $api_id)->firstOrFail();

        // Check if content type is frontend enabled
        if (! $contentType->is_frontend_enabled) {
            abort(404, 'This content type is not enabled for frontend display.');
        }

        // Check if content type has frontend slug
        $frontendSlug = $contentType->getFrontendSlug();

        // For single content types, get the first (and only) entry
        $entry = app(\App\Services\Entries\EntryTable::class)->query($contentType)->first();

        if (! $entry) {
            abort(404, 'No content found for this single content type.');
        }

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forContentManager($entry->id);

        $presenter = app(ContentManagerFrontendPresenter::class);
        $neighbors = app(ContentManagerNeighborResolver::class);
        $discovery = app(ContentManagerArticleDiscoveryResolver::class);
        $chatPolicy = app(ContentManagerPublicChatPolicy::class);

        // Directly render the frontend view with preview data
        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $presenter->presentEntry($contentType, $entry),
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => true,
            'neighborEntries' => $neighbors->resolve($contentType, $entry),
            'articleDiscovery' => $discovery->resolve($contentType, $entry),
            'chatWidgetSuppressed' => ! $chatPolicy->shouldShowWidgetForEntry($contentType, $entry),
        ]);
    }

    /**
     * Morph "type" for dynamic content rows: unique per storage table (avoids id collisions across types).
     */
    protected function contentManagerEntryMorphType(ContentType $contentType): string
    {
        return (string) $contentType->table_name;
    }

    /**
     * Same rules as the Content Manager edit UI: explicit per-field flag, or text-like types when the type is translatable.
     */
    protected function contentManagerFieldAcceptsLocaleOverride(ContentTypeField $field, ContentType $contentType): bool
    {
        if (! $contentType->is_translatable) {
            return false;
        }
        if ($field->api_id === 'slug') {
            return false;
        }
        if (in_array($field->api_id, ['featured_image', 'featuredimage'], true)) {
            return false;
        }
        if ($field->is_translatable) {
            return true;
        }

        return in_array($field->type, ['text', 'textarea', 'richtext', 'email', 'json'], true);
    }

    /**
     * Content Manager tabs use frontend-active languages; the primary tab matches the frontend default.
     */
    protected function resolveDefaultFrontendLanguageCode(): string
    {
        $lang = Language::query()
            ->where('is_frontend_default', true)
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->first();

        if ($lang) {
            return $lang->code;
        }

        $lang = Language::query()
            ->where('is_default', true)
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->first();

        if ($lang) {
            return $lang->code;
        }

        $lang = Language::query()
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->orderBy('sort_order')
            ->first();

        return $lang?->code ?? 'en';
    }

    /**
     * @return array{translationLanguages: array<int, array<string, mixed>>, defaultLanguageCode: string, entryTranslations: array<string, array<string, string>>}
     */
    protected function buildContentManagerEditTranslationProps(ContentType $contentType, int|string $id): array
    {
        $id = (int) $id;

        $translationLanguages = Language::query()
            ->where('is_active', true)
            ->where('is_frontend_active', true)
            ->get(['id', 'code', 'name', 'native_name', 'locale', 'is_rtl', 'is_frontend_default'])
            ->map(fn (Language $l) => [
                'id' => $l->id,
                'code' => $l->code,
                'name' => $l->name,
                'native_name' => $l->native_name,
                'locale' => $l->locale,
                'is_rtl' => (bool) $l->is_rtl,
                'is_frontend_default' => (bool) $l->is_frontend_default,
            ])
            ->values()
            ->all();

        $defaultLanguageCode = $this->resolveDefaultFrontendLanguageCode();
        $frontendCodes = array_column($translationLanguages, 'code');
        if ($translationLanguages !== [] && ! in_array($defaultLanguageCode, $frontendCodes, true)) {
            $defaultLanguageCode = $translationLanguages[0]['code'];
        }
        $entryTranslations = [];

        if ($contentType->is_translatable && $contentType->table_name) {
            $morphType = $this->contentManagerEntryMorphType($contentType);
            $translationRows = TranslatableContent::query()
                ->where('translatable_type', $morphType)
                ->where('translatable_id', $id)
                ->get();

            $langIds = $translationRows->pluck('language_id')->unique()->filter();
            $languagesById = Language::withoutGlobalScopes()
                ->whereIn('id', $langIds)
                ->get()
                ->keyBy('id');

            foreach ($translationRows as $row) {
                $lang = $languagesById->get($row->language_id);
                if (! $lang) {
                    continue;
                }
                $entryTranslations[$lang->code][$row->field_name] = $row->field_value;
            }
        }

        return [
            'translationLanguages' => $translationLanguages,
            'defaultLanguageCode' => $defaultLanguageCode,
            'entryTranslations' => $entryTranslations,
        ];
    }

    /**
     * @param  Collection<int, ContentTypeField>  $fields
     */
    protected function syncContentManagerEntryTranslations(
        ContentType $contentType,
        int $entryId,
        mixed $localePayload,
        $fields,
        string $defaultLanguageCode
    ): void {
        if (! $contentType->is_translatable || empty($contentType->table_name)) {
            return;
        }

        if (! is_array($localePayload)) {
            return;
        }

        $morphType = $this->contentManagerEntryMorphType($contentType);
        $userId = Auth::id();
        $fieldByApiId = $fields->keyBy('api_id');

        foreach ($localePayload as $langCode => $fieldValues) {
            if (! is_string($langCode) || ! is_array($fieldValues)) {
                continue;
            }

            if ($langCode === $defaultLanguageCode) {
                continue;
            }

            $language = Language::withoutGlobalScopes()->where('code', $langCode)->first();
            if (! $language) {
                continue;
            }

            foreach ($fieldValues as $fieldApiId => $value) {
                if ($fieldApiId === 'slug') {
                    continue;
                }

                $fieldDef = $fieldByApiId->get($fieldApiId);
                if (! $fieldDef || ! $this->contentManagerFieldAcceptsLocaleOverride($fieldDef, $contentType)) {
                    continue;
                }

                if ($value === null || $value === '') {
                    TranslatableContent::query()
                        ->where('translatable_type', $morphType)
                        ->where('translatable_id', $entryId)
                        ->where('language_id', $language->id)
                        ->where('field_name', $fieldApiId)
                        ->delete();

                    continue;
                }

                $stored = $this->normalizeTranslationFieldValue($value);

                $model = TranslatableContent::firstOrNew([
                    'translatable_type' => $morphType,
                    'translatable_id' => $entryId,
                    'language_id' => $language->id,
                    'field_name' => $fieldApiId,
                ]);
                $model->field_value = $stored;
                $model->updated_by = $userId;
                if (! $model->exists) {
                    $model->created_by = $userId;
                }
                $model->save();
            }
        }
    }

    protected function normalizeTranslationFieldValue(mixed $value): string
    {
        if (is_array($value) || is_object($value)) {
            return json_encode($value);
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        return (string) $value;
    }
}
