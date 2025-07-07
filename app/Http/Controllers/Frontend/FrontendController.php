<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\PageBuilder\Models\PageBuilderData;
use App\Services\UrlStructureService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class FrontendController extends Controller
{
    protected UrlStructureService $urlService;

    public function __construct(UrlStructureService $urlService)
    {
        $this->urlService = $urlService;
    }

    /**
     * Display the home page
     */
    public function home()
    {
        return Inertia::render('Frontend/Welcome/Index');
    }

    /**
     * Display dynamic content entries for a content type
     */
    public function showContentManager($contentTypeSlug, $identifier)
    {
        $contentType = ContentType::where('api_id', $contentTypeSlug)
            ->orWhere('frontend_slug', $contentTypeSlug)
            ->where('is_frontend_enabled', true)
            ->firstOrFail();

        // Get the entry
        $tableName = $contentType->table_name;
        $entry = DB::table($tableName);

        // Check if this is a preview request
        $isPreviewRequest = request()->has('preview');
        
        // Check if user is admin (including token-based auth)
        $isAdmin = $this->isAdmin();
        
        // Allow preview of draft content if user is admin or has preview parameter
        if (!$isPreviewRequest && !$isAdmin) {
            $entry->where('status', 'published');
        }

        // Try to find by slug first, then by ID (since we now have proper slugs)
        $entry = $entry->where(function($query) use ($identifier) {
            $query->where('slug', $identifier)
                  ->orWhere('id', $identifier);
        })->first();

        if (!$entry) {
            // If it's a preview request and entry not found, provide helpful error
            if ($isPreviewRequest) {
                abort(404, 'Entry not found. Please check if the entry exists and you have permission to preview it.');
            }
            abort(404);
        }

        // For preview requests, check if user has permission
        if ($isPreviewRequest && !$isAdmin) {
            abort(403, 'You do not have permission to preview this content. Please log in as an administrator.');
        }

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forContentManager($entry->id);

        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $entry,
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => $entry->status === 'draft' && ($isPreviewRequest || $isAdmin),
        ]);
    }

    /**
     * Display dynamic content listing for a content type
     */
    public function showContentManagerListing($contentType)
    {
        $tableName = $contentType->table_name;
        $entries = DB::table($tableName)
            ->where('status', 'published')
            ->orderBy('created_at', 'desc')
            ->paginate(12);

        return Inertia::render('Frontend/DynamicContentListing', [
            'entries' => $entries,
            'contentType' => $contentType,
            'url' => request()->url(),
        ]);
    }

    /**
     * Display a collection of dynamic content entries
     */
    public function showContentManagerCollection(Request $request, $contentTypeSlug)
    {
        $contentType = ContentType::where('frontend_slug', $contentTypeSlug)
            ->orWhere('api_id', $contentTypeSlug)
            ->first();

        if (!$contentType || !$contentType->is_frontend_enabled) {
            abort(404);
        }

        $entries = $this->getContentManagerEntries($contentType, $request);

        return Inertia::render('Frontend/DynamicContentListing', [
            'contentType' => $contentType,
            'entries' => $entries,
            'pagination' => $entries->toArray(),
        ]);
    }

    /**
     * Find a dynamic content entry by slug or ID
     */
    protected function findContentManagerEntry(ContentType $contentType, $identifier)
    {
        if (!Schema::hasTable($contentType->table_name)) {
            return null;
        }

        $query = DB::table($contentType->table_name)
            ->whereNull('deleted_at');

        // Try to find by slug first, then by ID
        $entry = $query->where('slug', $identifier)->first();
        
        if (!$entry) {
            $entry = $query->where('id', $identifier)->first();
        }

        return $entry;
    }

    /**
     * Get dynamic content entries for collection display
     */
    protected function getContentManagerEntries(ContentType $contentType, Request $request)
    {
        if (!Schema::hasTable($contentType->table_name)) {
            return collect([]);
        }

        $query = DB::table($contentType->table_name)
            ->whereNull('deleted_at')
            ->where('status', 'published')
            ->orderBy('published_at', 'desc');

        // Handle search
        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        return $query->paginate(12);
    }

    /**
     * Check if the current user is an admin
     */
    protected function isAdmin(): bool
    {
        // Check for admin token in URL (for preview requests)
        if (request()->has('admin_token')) {
            $adminToken = request()->get('admin_token');
            $cachedUserId = cache()->get("admin_preview_{$adminToken}");
            
            // If we have a cached user ID, they're an admin
            if ($cachedUserId) {
                return true;
            }
        }
        
        if (!auth()->check()) {
            return false;
        }

        $user = auth()->user();
        
        // Check if user has admin role or admin permissions
        $hasAdminRole = method_exists($user, 'hasRole') && $user->hasRole('admin');
        $hasAdminPermission = method_exists($user, 'hasPermissionTo') && (
            $user->hasPermissionTo('access-admin') || 
            $user->hasPermissionTo('view-draft-content')
        );
        
        // Also check if user is in admin guard (for admin panel users)
        $isAdminGuard = auth()->getDefaultDriver() === 'web' && 
                       session()->has('admin_session') && 
                       session('admin_session') === true;
        
        return $hasAdminRole || $hasAdminPermission || $isAdminGuard;
    }
} 