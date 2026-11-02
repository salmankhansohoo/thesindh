<?php

namespace App\Http\Controllers\Api;

use App\Models\ContentType;
use App\Http\Controllers\Controller;
use App\Services\PublicEntryVisibility;
use App\Services\TableSchema;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;

class ContentApiController extends Controller
{
    /**
     * System columns the public API may return, besides the type's own fields.
     * Author and editor ids, view counts and internal settings stay private.
     */
    private const PUBLIC_SYSTEM_COLUMNS = ['id', 'slug', 'is_featured', 'seo_settings', 'published_at', 'created_at', 'updated_at'];

    public function __construct(
        protected PublicEntryVisibility $publicEntries,
    ) {}

    protected function applyPublicEntryFilters(Builder $query, string $tableName): Builder
    {
        return $this->publicEntries->apply($query, $tableName);
    }

    /**
     * Columns of this type's table that the public API returns.
     *
     * @return list<string>
     */
    protected function publicColumns(ContentType $contentType): array
    {
        $allowed = array_merge(self::PUBLIC_SYSTEM_COLUMNS, $contentType->contentTypeFields()->pluck('api_id')->all());
        $existing = DB::getSchemaBuilder()->getColumnListing($contentType->table_name);

        return array_values(array_intersect($existing, $allowed));
    }

    /**
     * Publicly visible entries of a type, limited to its public columns.
     */
    /**
     * Entries an editor can link to from a relation field: published and not trashed, including
     * scheduled ones (owner decision, 2 Nov). Public pages still hide those until their date.
     */
    protected function linkableEntries(string $table): Builder
    {
        $query = DB::table($table)->where("{$table}.status", 'published');

        if (TableSchema::hasColumn($table, 'deleted_at')) {
            $query->whereNull("{$table}.deleted_at");
        }

        return $query;
    }

    protected function markScheduled(object $entry): object
    {
        $entry->scheduled = ! empty($entry->published_at) && \Illuminate\Support\Carbon::parse($entry->published_at)->isFuture();

        return $entry;
    }

    /**
     * 1–100 entries per page (0, negative or non-numeric values can't reach the paginator).
     */
    protected function perPage(Request $request, int $default): int
    {
        return max(1, min($request->integer('per_page', $default), 100));
    }

    /**
     * A search term of at most 200 characters.
     */
    protected function searchTerm(Request $request, string $key): string
    {
        return mb_substr(trim((string) $request->string($key)), 0, 200);
    }

    protected function publicEntryQuery(ContentType $contentType): Builder
    {
        $table = $contentType->table_name;

        return $this->applyPublicEntryFilters(DB::table($table), $table)
            ->select(array_map(fn (string $column) => "{$table}.{$column}", $this->publicColumns($contentType)));
    }
    /**
     * Get all content types.
     */
    public function contentTypes()
    {
        $contentTypes = ContentType::where('is_published', true)
            ->where('is_api_enabled', true)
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
                    'fields' => $contentType->contentTypeFields->map(function ($field) {
                        return [
                            'name' => $field->name,
                            'api_id' => $field->api_id,
                            'type' => $field->type,
                            'is_required' => $field->is_required,
                            'is_translatable' => $field->is_translatable,
                        ];
                    }),
                ];
            });

        return response()->json([
            'data' => $contentTypes,
        ]);
    }

    /**
     * Get entries for a specific content type.
     */
    public function getEntries(Request $request, $apiId)
    {
        $contentType = ContentType::where('api_id', $apiId)
            ->where('is_published', true)
            ->where('is_api_enabled', true)
            ->firstOrFail();

        if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'content_type' => $contentType->name,
                    'total' => 0,
                ]
            ]);
        }

        $query = $this->publicEntryQuery($contentType);

        // Add search functionality
        if ($request->filled('search')) {
            $search = $this->searchTerm($request, 'search');
            $fields = $contentType->contentTypeFields()
                ->whereIn('type', ['text', 'textarea', 'richtext', 'markdown'])
                ->pluck('api_id');

            $query->where(function ($q) use ($fields, $search) {
                foreach ($fields as $field) {
                    $q->orWhere($field, 'LIKE', "%{$search}%");
                }
            });
        }

        // Add sorting (public columns only)
        $sortBy = (string) $request->string('sort_by', 'created_at');
        $sortOrder = strtolower((string) $request->get('sort_order', 'desc')) === 'asc' ? 'asc' : 'desc';

        if (in_array($sortBy, $this->publicColumns($contentType), true)) {
            $query->orderBy($sortBy, $sortOrder);
        }

        // Add pagination: 1–100 per page, page 1 or later
        $perPage = $this->perPage($request, 15);
        $page = max(1, $request->integer('page', 1));

        $total = $query->count();
        $entries = $query
            ->skip(($page - 1) * $perPage)
            ->take($perPage)
            ->get();

        return response()->json([
            'data' => $entries,
            'meta' => [
                'content_type' => $contentType->name,
                'api_id' => $contentType->api_id,
                'kind' => $contentType->kind,
                'total' => $total,
                'per_page' => $perPage,
                'current_page' => $page,
                'last_page' => ceil($total / $perPage),
            ]
        ]);
    }

    /**
     * Get a specific entry.
     */
    public function getEntry($apiId, $id)
    {
        $contentType = ContentType::where('api_id', $apiId)
            ->where('is_published', true)
            ->where('is_api_enabled', true)
            ->firstOrFail();

        if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
            abort(404, 'Content not found');
        }

        $entry = $this->publicEntryQuery($contentType)
            ->where("{$contentType->table_name}.id", $id)
            ->first();

        if (! $entry) {
            abort(404, 'Content not found');
        }

        return response()->json([
            'data' => $entry,
            'meta' => [
                'content_type' => $contentType->name,
                'api_id' => $contentType->api_id,
                'kind' => $contentType->kind,
            ]
        ]);
    }

    /**
     * Get entry by slug (if slug field exists).
     */
    public function getEntryBySlug($apiId, $slug)
    {
        $contentType = ContentType::where('api_id', $apiId)
            ->where('is_published', true)
            ->where('is_api_enabled', true)
            ->firstOrFail();

        if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
            abort(404, 'Content not found');
        }

        // A field of type "slug" if the type has one, otherwise the built-in slug column.
        $slugColumn = $contentType->contentTypeFields()->where('type', 'slug')->value('api_id') ?? 'slug';

        $entry = $this->publicEntryQuery($contentType)
            ->where("{$contentType->table_name}.{$slugColumn}", $slug)
            ->first();

        if (! $entry) {
            abort(404, 'Content not found');
        }

        return response()->json([
            'data' => $entry,
            'meta' => [
                'content_type' => $contentType->name,
                'api_id' => $contentType->api_id,
                'kind' => $contentType->kind,
            ]
        ]);
    }

    /**
     * Get single type content (for homepage, settings, etc.).
     */
    public function getSingleType($apiId)
    {
        $contentType = ContentType::where('api_id', $apiId)
            ->where('kind', 'single')
            ->where('is_published', true)
            ->where('is_api_enabled', true)
            ->firstOrFail();

        if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
            return response()->json([
                'data' => null,
                'meta' => [
                    'content_type' => $contentType->name,
                    'api_id' => $contentType->api_id,
                    'kind' => $contentType->kind,
                ]
            ]);
        }

        // For single types, get the first (and ideally only) entry
        $entry = $this->publicEntryQuery($contentType)->first();

        return response()->json([
            'data' => $entry,
            'meta' => [
                'content_type' => $contentType->name,
                'api_id' => $contentType->api_id,
                'kind' => $contentType->kind,
            ]
        ]);
    }

    /**
     * Search across multiple content types.
     */
    public function search(Request $request)
    {
        $query = $this->searchTerm($request, 'q');
        $contentTypeIds = array_slice(array_filter((array) $request->input('content_types', []), 'is_string'), 0, 20);

        if (!$query) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'query' => $query,
                    'total' => 0,
                ]
            ]);
        }

        $contentTypesQuery = ContentType::where('is_published', true)->where('is_api_enabled', true);

        if (!empty($contentTypeIds)) {
            $contentTypesQuery->whereIn('api_id', $contentTypeIds);
        }

        $contentTypes = $contentTypesQuery->with(['contentTypeFields'])->get();
        $results = [];

        foreach ($contentTypes as $contentType) {
            if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
                continue;
            }

            $searchableFields = $contentType->contentTypeFields()
                ->whereIn('type', ['text', 'textarea', 'richtext', 'markdown'])
                ->pluck('api_id');

            if ($searchableFields->isEmpty()) {
                continue;
            }

            $dbQuery = $this->publicEntryQuery($contentType);

            $dbQuery->where(function ($q) use ($searchableFields, $query) {
                foreach ($searchableFields as $field) {
                    $q->orWhere($field, 'LIKE', "%{$query}%");
                }
            });

            $entries = $dbQuery->limit(10)->get();

            foreach ($entries as $entry) {
                $results[] = [
                    'content_type' => $contentType->api_id,
                    'content_type_name' => $contentType->name,
                    'entry' => $entry,
                ];
            }
        }

        return response()->json([
            'data' => $results,
            'meta' => [
                'query' => $query,
                'total' => count($results),
            ]
        ]);
    }

    /**
     * Get content types for navigation sidebar.
     */
    public function getNavigationTypes(): JsonResponse
    {
        $contentTypes = ContentType::where('is_published', true)
            ->select('id', 'name', 'api_id', 'kind', 'singular_name', 'plural_name')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $contentTypes->map(function ($type) {
                return [
                    'id' => $type->id,
                    'name' => $type->name,
                    'api_id' => $type->api_id,
                    'kind' => $type->kind,
                    'singular_name' => $type->singular_name,
                    'plural_name' => $type->plural_name,
                    'route' => route('admin.content-manager.index', ['content_type' => $type->api_id]),
                ];
            }),
        ]);
    }

    /**
     * Get relation entries for field components.
     */
    public function getRelationEntries(Request $request, ContentType $contentType): JsonResponse
    {
        // {contentType} is bound to the model by api_id (AppServiceProvider).
        $type = $contentType;
        abort_unless($type->is_published, 404);

        $perPage = $this->perPage($request, 20);
        $tableName = $type->table_name;
        
        if (!DB::getSchemaBuilder()->hasTable($tableName)) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ]
            ]);
        }

        $query = $this->linkableEntries($tableName)->orderBy('created_at', 'desc');

        $entries = $query->paginate($perPage);
        $entries->getCollection()->transform(fn ($entry) => $this->markScheduled($entry));

        return response()->json([
            'data' => $entries->items(),
            'meta' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
            ]
        ]);
    }

    /**
     * Search relation entries for field components.
     */
    public function searchRelationEntries(Request $request, ContentType $contentType): JsonResponse
    {
        // {contentType} is bound to the model by api_id (AppServiceProvider).
        $type = $contentType;
        abort_unless($type->is_published, 404);

        $search = $this->searchTerm($request, 'search');
        $perPage = $this->perPage($request, 20);
        $tableName = $type->table_name;
        
        if (!DB::getSchemaBuilder()->hasTable($tableName)) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ]
            ]);
        }

        $query = $this->linkableEntries($tableName)->orderBy('created_at', 'desc');

        // Search the usual label columns this table has
        $columns = array_values(array_filter(['title', 'name', 'slug'], fn (string $column) => TableSchema::hasColumn($tableName, $column)));
        if ($search !== '' && $columns !== []) {
            $query->where(function ($q) use ($search, $columns) {
                foreach ($columns as $column) {
                    $q->orWhere($column, 'like', "%{$search}%");
                }
            });
        }

        $entries = $query->paginate($perPage);
        $entries->getCollection()->transform(fn ($entry) => $this->markScheduled($entry));

        return response()->json([
            'data' => $entries->items(),
            'meta' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
            ]
        ]);
    }
}
