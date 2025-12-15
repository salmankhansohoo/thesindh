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
        return Inertia::render('Public/Home', [
            'stats' => [
                'historicalSites' => 50,
                'culturalFestivals' => 25,
                'languages' => 5,
                'population' => '55.6M'
            ]
        ]);
    }

    /**
     * Display the history page
     */
    public function history()
    {
        return Inertia::render('Public/History');
    }

    /**
     * Display the culture page
     */
    public function culture()
    {
        return Inertia::render('Public/Culture');
    }

    /**
     * Display the geography page
     */
    public function geography()
    {
        return Inertia::render('Public/Geography');
    }

    /**
     * Display blogs listing
     */
    public function blogs(Request $request)
    {
        // Find the blog content type
        $contentType = ContentType::where('api_id', 'blog')
            ->orWhere('api_id', 'blogs')
            ->orWhere('api_id', 'post')
            ->orWhere('api_id', 'posts')
            ->where('is_frontend_enabled', true)
            ->first();

        if (!$contentType) {
            return Inertia::render('Public/Blogs/Index', [
                'posts' => [
                    'data' => [],
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => 12,
                    'total' => 0
                ],
                'categories' => []
            ]);
        }

        $tableName = $contentType->table_name;
        
        if (!Schema::hasTable($tableName)) {
            return Inertia::render('Public/Blogs/Index', [
                'posts' => [
                    'data' => [],
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => 12,
                    'total' => 0
                ],
                'categories' => []
            ]);
        }

        $query = DB::table($tableName)
            ->where('status', 'published')
            ->whereNotNull('published_at')
            ->orderBy('published_at', 'desc');

        // Filter by category if provided
        $selectedCategory = null;
        if ($request->has('category')) {
            $selectedCategory = $request->get('category');
            // You can implement category filtering based on your data structure
        }

        $posts = $query->paginate(12);

        // Transform posts data
        $transformedPosts = collect($posts->items())->map(function ($post) {
            $data = is_string($post->data ?? null) ? json_decode($post->data, true) : ($post->data ?? []);
            
            return [
                'id' => $post->id,
                'title' => $data['title'] ?? $post->title ?? 'Untitled',
                'slug' => $post->slug ?? $post->id,
                'excerpt' => $data['excerpt'] ?? $data['description'] ?? '',
                'content' => $data['content'] ?? '',
                'featured_image' => $data['featured_image'] ?? $data['image'] ?? null,
                'published_at' => $post->published_at,
                'author' => [
                    'name' => $data['author_name'] ?? 'Admin',
                    'avatar' => $data['author_avatar'] ?? null
                ],
                'category' => isset($data['category']) ? [
                    'name' => $data['category'],
                    'slug' => \Illuminate\Support\Str::slug($data['category'])
                ] : null,
                'reading_time' => isset($data['content']) ? ceil(str_word_count(strip_tags($data['content'])) / 200) : 5
            ];
        });

        return Inertia::render('Public/Blogs/Index', [
            'posts' => [
                'data' => $transformedPosts,
                'current_page' => $posts->currentPage(),
                'last_page' => $posts->lastPage(),
                'per_page' => $posts->perPage(),
                'total' => $posts->total()
            ],
            'categories' => [],
            'selectedCategory' => $selectedCategory
        ]);
    }

    /**
     * Display single blog post
     */
    public function blogShow($slug)
    {
        // Find the blog content type
        $contentType = ContentType::where('api_id', 'blog')
            ->orWhere('api_id', 'blogs')
            ->orWhere('api_id', 'post')
            ->orWhere('api_id', 'posts')
            ->where('is_frontend_enabled', true)
            ->first();

        if (!$contentType) {
            abort(404);
        }

        $tableName = $contentType->table_name;
        
        if (!Schema::hasTable($tableName)) {
            abort(404);
        }

        $post = DB::table($tableName)
            ->where('slug', $slug)
            ->orWhere('id', $slug)
            ->where('status', 'published')
            ->first();

        if (!$post) {
            abort(404);
        }

        $data = is_string($post->data ?? null) ? json_decode($post->data, true) : ($post->data ?? []);
        
        $transformedPost = [
            'id' => $post->id,
            'title' => $data['title'] ?? $post->title ?? 'Untitled',
            'slug' => $post->slug ?? $post->id,
            'excerpt' => $data['excerpt'] ?? $data['description'] ?? '',
            'content' => $data['content'] ?? '',
            'featured_image' => $data['featured_image'] ?? $data['image'] ?? null,
            'published_at' => $post->published_at,
            'author' => [
                'name' => $data['author_name'] ?? 'Admin',
                'avatar' => $data['author_avatar'] ?? null,
                'bio' => $data['author_bio'] ?? null
            ],
            'category' => isset($data['category']) ? [
                'name' => $data['category'],
                'slug' => \Illuminate\Support\Str::slug($data['category'])
            ] : null,
            'tags' => isset($data['tags']) ? collect($data['tags'])->map(function ($tag) {
                return [
                    'name' => $tag,
                    'slug' => \Illuminate\Support\Str::slug($tag)
                ];
            })->toArray() : [],
            'reading_time' => isset($data['content']) ? ceil(str_word_count(strip_tags($data['content'])) / 200) : 5
        ];

        // Get related posts
        $relatedPosts = DB::table($tableName)
            ->where('status', 'published')
            ->where('id', '!=', $post->id)
            ->orderBy('published_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($relatedPost) {
                $relatedData = is_string($relatedPost->data ?? null) ? json_decode($relatedPost->data, true) : ($relatedPost->data ?? []);
                return [
                    'id' => $relatedPost->id,
                    'title' => $relatedData['title'] ?? $relatedPost->title ?? 'Untitled',
                    'slug' => $relatedPost->slug ?? $relatedPost->id,
                    'excerpt' => $relatedData['excerpt'] ?? $relatedData['description'] ?? '',
                    'featured_image' => $relatedData['featured_image'] ?? $relatedData['image'] ?? null,
                ];
            });

        return Inertia::render('Public/Blogs/Show', [
            'post' => $transformedPost,
            'relatedPosts' => $relatedPosts
        ]);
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