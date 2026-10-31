<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Icon;
use App\Services\IconSyncService;
use App\Services\IconRenderService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class IconController extends Controller
{
    public function __construct(
        private IconSyncService $iconService,
        private IconRenderService $iconRenderService
    ) {}

    /**
     * Get all active icons with optional filtering and pre-rendered SVG HTML
     */
    public function index(Request $request): JsonResponse
    {
        $category = $request->get('category');
        $search = $request->get('search');
        // At most 100 icons per page, however many are asked for.
        $limit = max(1, min($request->integer('limit', 100), 100));
        $offset = max(0, $request->integer('offset', 0));
        
        // Build the query
        $query = Icon::active();
        
        if ($category) {
            $query->byCategory($category);
        }
        
        if ($search) {
            $query->search($search);
        }
        
        $query->orderBy('display_name');
        
        // Get total count
        $total = $query->count();
        
        // Get paginated results
        $icons = $query->skip($offset)->take($limit)->get();
        
        // Render SVG HTML for each icon
        $iconsWithHtml = $this->iconRenderService->renderIconsForApi(
            $icons->toArray(),
            [
                'width' => '24',
                'height' => '24',
                'class' => 'h-6 w-6'
            ]
        );
        
        return response()->json([
            'success' => true,
            'data' => $iconsWithHtml,
            'meta' => [
                'total' => $total,
                'limit' => $limit,
                'offset' => $offset,
                'has_more' => ($offset + $limit) < $total,
                'category' => $category,
                'search' => $search,
            ]
        ]);
    }

    /**
     * Get all available categories
     */
    public function categories(): JsonResponse
    {
        $categories = $this->iconService->getCategories();
        
        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Get a specific icon with rendered HTML
     */
    public function show(string $iconName): JsonResponse
    {
        $icon = $this->iconRenderService->getIconWithHtml($iconName, [
            'width' => '24',
            'height' => '24',
            'class' => 'h-6 w-6'
        ]);
        
        if (!$icon) {
            return response()->json([
                'success' => false,
                'message' => 'Icon not found',
            ], 404);
        }
        
        return response()->json([
            'success' => true,
            'data' => $icon,
        ]);
    }

    /**
     * Sync icons with Lucide (admin only)
     */
    public function sync(): JsonResponse
    {
        abort_unless(auth()->user()?->isSuperAdmin(), 403, 'Only a super admin can sync the icon library.');

        try {
            $result = $this->iconService->syncLucideIcons();
            
            return response()->json([
                'success' => true,
                'message' => 'Icons synced successfully',
                'data' => $result,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to sync icons: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Search icons by name or tags
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->get('q', '');
        $limit = max(1, min($request->integer('limit', 50), 100));
        
        if (empty($query)) {
            return response()->json([
                'success' => true,
                'data' => [],
                'meta' => ['total' => 0]
            ]);
        }
        
        $icons = Icon::active()
            ->search($query)
            ->orderBy('display_name')
            ->take($limit)
            ->get();
        
        // Render SVG HTML for search results
        $iconsWithHtml = $this->iconRenderService->renderIconsForApi(
            $icons->toArray(),
            [
                'width' => '24',
                'height' => '24',
                'class' => 'h-6 w-6'
            ]
        );
        
        return response()->json([
            'success' => true,
            'data' => $iconsWithHtml,
            'meta' => [
                'total' => $icons->count(),
                'query' => $query,
            ]
        ]);
    }

    /**
     * Get sync status
     */
    public function syncStatus(): JsonResponse
    {
        try {
            $status = $this->iconService->getSyncStatus();
            
            return response()->json([
                'success' => true,
                'data' => $status,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get sync status: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Check for changes and sync icons
     */
    public function checkAndSync(): JsonResponse
    {
        abort_unless(auth()->user()?->isSuperAdmin(), 403, 'Only a super admin can sync the icon library.');

        try {
            $result = $this->iconService->checkAndSyncIcons();
            
            return response()->json([
                'success' => true,
                'message' => 'Icons checked and synced successfully',
                'data' => $result,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check and sync icons: ' . $e->getMessage(),
            ], 500);
        }
    }
}
