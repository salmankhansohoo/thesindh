<?php

namespace App\Http\Controllers\Api;

use App\Models\ContentType;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;

class ContentApiController extends Controller
{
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

        $query = DB::table($contentType->table_name);

        // Filter by status (default to published)
        $status = $request->get('status', 'published');
        if ($status) {
            $query->where('status', $status);
        }

        // Add search functionality
        if ($request->has('search')) {
            $search = $request->get('search');
            $fields = $contentType->contentTypeFields()
                ->whereIn('type', ['text', 'textarea', 'richtext', 'markdown'])
                ->pluck('api_id');

            $query->where(function ($q) use ($fields, $search) {
                foreach ($fields as $field) {
                    $q->orWhere($field, 'LIKE', "%{$search}%");
                }
            });
        }

        // Add sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        if (DB::getSchemaBuilder()->hasColumn($contentType->table_name, $sortBy)) {
            $query->orderBy($sortBy, $sortOrder);
        }

        // Add pagination
        $perPage = min($request->get('per_page', 15), 100); // Max 100 items per page
        $page = $request->get('page', 1);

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

        $entry = DB::table($contentType->table_name)
            ->where('id', $id)
            ->where('status', 'published')
            ->first();

        if (!$entry) {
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
            ->firstOrFail();

        if (!DB::getSchemaBuilder()->hasTable($contentType->table_name)) {
            abort(404, 'Content not found');
        }

        // Check if slug field exists
        $slugField = $contentType->contentTypeFields()->where('type', 'slug')->first();
        if (!$slugField) {
            abort(404, 'Slug field not found for this content type');
        }

        $entry = DB::table($contentType->table_name)
            ->where($slugField->api_id, $slug)
            ->where('status', 'published')
            ->first();

        if (!$entry) {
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
        $entry = DB::table($contentType->table_name)
            ->where('status', 'published')
            ->first();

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
        $query = $request->get('q');
        $contentTypeIds = $request->get('content_types', []);

        if (!$query) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'query' => $query,
                    'total' => 0,
                ]
            ]);
        }

        $contentTypesQuery = ContentType::where('is_published', true);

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

            $dbQuery = DB::table($contentType->table_name)
                ->where('status', 'published');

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
    public function getRelationEntries(Request $request, string $contentType): JsonResponse
    {
        $type = ContentType::where('api_id', $contentType)
            ->where('is_published', true)
            ->firstOrFail();

        $perPage = min($request->get('per_page', 20), 100);
        $tableName = 'dynamic_' . $type->api_id;
        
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

        $query = DB::table($tableName)
            ->where('status', 'published')
            ->orderBy('created_at', 'desc');

        $entries = $query->paginate($perPage);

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
    public function searchRelationEntries(Request $request, string $contentType): JsonResponse
    {
        $type = ContentType::where('api_id', $contentType)
            ->where('is_published', true)
            ->firstOrFail();

        $search = $request->get('search', '');
        $perPage = min($request->get('per_page', 20), 100);
        $tableName = 'dynamic_' . $type->api_id;
        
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

        $query = DB::table($tableName)
            ->where('status', 'published')
            ->orderBy('created_at', 'desc');

        // Search in common fields that might exist
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        $entries = $query->paginate($perPage);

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
