<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Models\Post;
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
     * Display a specific page
     */
    public function showPage($identifier)
    {
        $query = Page::where('slug', $identifier);
        
        // Allow preview of draft content if user is admin or has preview parameter
        if (!request()->has('preview') && !$this->isAdmin()) {
            $query->where('status', 'published');
        }
        
        $page = $query->firstOrFail();

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forPage($page->id);

        return Inertia::render('Frontend/Page', [
            'page' => $page,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => $page->status === 'draft' && (request()->has('preview') || $this->isAdmin()),
        ]);
    }

    /**
     * Display a specific post
     */
    public function showPost($identifier)
    {
        $query = Post::with(['categories', 'tags', 'user'])
            ->where('slug', $identifier);
        
        // Allow preview of draft content if user is admin or has preview parameter
        if (!request()->has('preview') && !$this->isAdmin()) {
            $query->where('status', 'published');
        }
        
        $post = $query->firstOrFail();

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forPost($post->id);

        return Inertia::render('Frontend/Post', [
            'post' => $post,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => $post->status === 'draft' && (request()->has('preview') || $this->isAdmin()),
        ]);
    }

    /**
     * Display dynamic content entries for a content type
     */
    public function showDynamicContent($contentTypeSlug, $identifier)
    {
        $contentType = ContentType::where('api_id', $contentTypeSlug)
            ->orWhere('frontend_slug', $contentTypeSlug)
            ->where('is_frontend_enabled', true)
            ->firstOrFail();

        // Get the entry
        $tableName = $contentType->table_name;
        $entry = DB::table($tableName);

        // Allow preview of draft content if user is admin or has preview parameter
        if (!request()->has('preview') && !$this->isAdmin()) {
            $entry->where('status', 'published');
        }

        // Try to find by slug first, then by ID (since we now have proper slugs)
        $entry = $entry->where(function($query) use ($identifier) {
            $query->where('slug', $identifier)
                  ->orWhere('id', $identifier);
        })->first();

        if (!$entry) {
            abort(404);
        }

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forDynamicContent($entry->id);

        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $entry,
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => $entry->status === 'draft' && (request()->has('preview') || $this->isAdmin()),
        ]);
    }

    /**
     * Display dynamic content listing for a content type
     */
    public function showDynamicContentListing($contentType)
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
    public function showDynamicContentCollection(Request $request, $contentTypeSlug)
    {
        $contentType = ContentType::where('frontend_slug', $contentTypeSlug)
            ->orWhere('api_id', $contentTypeSlug)
            ->first();

        if (!$contentType || !$contentType->is_frontend_enabled) {
            abort(404);
        }

        $entries = $this->getDynamicContentEntries($contentType, $request);

        return Inertia::render('Frontend/DynamicContentCollection', [
            'contentType' => $contentType,
            'entries' => $entries,
            'pagination' => $entries->toArray(),
        ]);
    }

    /**
     * Display blog posts listing
     */
    public function showBlog(Request $request)
    {
        $posts = Post::where('status', 'published')
            ->with(['categories', 'tags', 'user'])
            ->orderBy('published_at', 'desc')
            ->paginate(10);

        return Inertia::render('Frontend/Blog', [
            'posts' => $posts->getCollection(),
            'pagination' => $posts->toArray(),
        ]);
    }

    /**
     * Find a page by slug or ID
     */
    protected function findPage($identifier)
    {
        $page = Page::where('slug', $identifier)
            ->orWhere('id', $identifier)
            ->first();

        return $page;
    }

    /**
     * Find a post by slug or ID
     */
    protected function findPost($identifier)
    {
        $post = Post::where('slug', $identifier)
            ->orWhere('id', $identifier)
            ->with(['categories', 'tags', 'user'])
            ->first();

        return $post;
    }

    /**
     * Find a dynamic content entry by slug or ID
     */
    protected function findDynamicContentEntry(ContentType $contentType, $identifier)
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
    protected function getDynamicContentEntries(ContentType $contentType, Request $request)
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
        if (!auth()->check()) {
            return false;
        }

        $user = auth()->user();
        
        // Check if user has admin role or admin permissions
        return $user->hasRole('admin') || 
               $user->hasPermissionTo('access-admin') || 
               $user->hasPermissionTo('view-draft-content');
    }
} 