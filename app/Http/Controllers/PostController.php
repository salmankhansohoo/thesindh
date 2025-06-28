<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\Category;
use App\Models\Tag;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use App\Traits\HasPermissionChecking;
use App\Models\GlobalSetting;

class PostController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'posts';

    public function index(Request $request)
    {
        $this->checkPermission('view-posts');
        $perPage = min($request->get('per_page', 10), 100);
        $search = $request->get('search', '');
        $tab = $request->get('tab', 'all');

        $query = Post::with(['user', 'categories', 'tags']);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($tab === 'published') {
            $query->where('status', 'published');
        } elseif ($tab === 'draft') {
            $query->where('status', 'draft');
        } elseif ($tab === 'trash') {
            $query->onlyTrashed();
        } elseif ($tab === 'all') {
            $query->withoutTrashed();
        }

        $posts = $query->orderByDesc('created_at')->paginate($perPage);
        $posts->withQueryString();

        $tabCounts = [
            'all' => Post::withoutTrashed()->count(),
            'published' => Post::where('status', 'published')->withoutTrashed()->count(),
            'draft' => Post::where('status', 'draft')->withoutTrashed()->count(),
            'trash' => Post::onlyTrashed()->count(),
        ];

        return Inertia::render('Admin/Posts/Index', [
            'posts' => $posts->toArray(),
            'tabCounts' => $tabCounts,
            'filters' => ['search' => $search, 'tab' => $tab, 'per_page' => $perPage],
            'pageBuilderEnabledPosts' => (bool) GlobalSetting::getSetting('pagebuilder_enabled_posts', false),
        ]);
    }

    public function create()
    {
        $this->checkPermission('create-posts');
        return Inertia::render('Admin/Posts/Create', [
            'categories' => Category::all(),
            'tags' => Tag::all(),
        ]);
    }

    public function store(Request $request)
    {
        $this->checkPermission('create-posts');
        $validatedData = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:posts,slug',
            'status' => 'required|in:draft,published,archived',
            'tag_ids' => 'nullable|array',
            'tag_ids.*' => 'integer|exists:tags,id',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'integer|exists:categories,id',
        ]);

        if (empty($validatedData['slug'])) {
            $validatedData['slug'] = Str::slug($validatedData['title']);
            $originalSlug = $validatedData['slug'];
            $count = 1;
            while (Post::where('slug', $validatedData['slug'])->exists()) {
                $validatedData['slug'] = $originalSlug . '-' . $count++;
            }
        }

        $postPayload = [
            'title' => $validatedData['title'],
            'slug' => $validatedData['slug'],
            'user_id' => Auth::id(),
            'status' => $validatedData['status'],
            'created_by' => Auth::id(),
        ];

        // Set publishing information if status is published
        if ($validatedData['status'] === 'published') {
            $postPayload['published_at'] = now();
            $postPayload['published_by'] = Auth::id();
        }

        $post = DB::transaction(function () use ($request, $validatedData, $postPayload) {
            $post = Post::create($postPayload);

            Log::info('Attempting to sync tags for new post.', ['post_id' => $post->id, 'tag_ids' => $request->input('tag_ids')]);
            if ($request->filled('tag_ids') && is_array($request->input('tag_ids'))) {
                $post->tags()->sync($request->input('tag_ids'));
                Log::info('Tags synced.', ['tag_ids' => $request->input('tag_ids')]);
            } else {
                $post->tags()->sync([]);
                Log::info('No tags provided or invalid format, detaching all tags.');
            }

            Log::info('Attempting to sync categories for new post.', ['post_id' => $post->id, 'category_ids' => $request->input('category_ids')]);
            if ($request->filled('category_ids') && is_array($request->input('category_ids'))) {
                $post->categories()->sync($request->input('category_ids'));
                Log::info('Categories synced.', ['category_ids' => $request->input('category_ids')]);
            } else {
                $post->categories()->sync([]);
                Log::info('No categories provided or invalid format, detaching all categories.');
            }

            return $post;
        });

        return redirect()->route('admin.posts.index')->with('success', 'Post created successfully.');
    }

    public function show(Post $post)
    {
        $this->checkPermission('view-posts');
        $post->load(['user', 'categories', 'tags']);
        return Inertia::render('Admin/Posts/Show', [
            'post' => $post,
        ]);
    }

    public function edit($id)
    {
        $this->checkPermission('edit-posts');
        $post = Post::findOrFail($id);
        $post->load(['categories', 'tags']);
        return Inertia::render('Admin/Posts/Edit', [
            'post' => $post,
            'categories' => Category::all(),
            'tags' => Tag::all(),
        ]);
    }

    public function update(Request $request, $id)
    {
        $this->checkPermission('edit-posts');
        $post = Post::findOrFail($id);
        $validatedData = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:posts,slug,' . $post->id,
            'status' => 'required|in:draft,published,archived',
            'tag_ids' => 'nullable|array',
            'tag_ids.*' => 'integer|exists:tags,id',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'integer|exists:categories,id',
        ]);

        if (empty($validatedData['slug']) && $validatedData['title'] !== $post->title) {
            $validatedData['slug'] = Str::slug($validatedData['title']);
            $originalSlug = $validatedData['slug'];
            $count = 1;
            while (Post::where('slug', $validatedData['slug'])->where('id', '!=', $post->id)->exists()) {
                $validatedData['slug'] = $originalSlug . '-' . $count++;
            }
        } elseif (empty($validatedData['slug'])) {
            unset($validatedData['slug']);
        }

        $postPayload = [
            'title' => $validatedData['title'],
            'slug' => $validatedData['slug'] ?? $post->slug,
            'status' => $validatedData['status'],
            'updated_by' => Auth::id(),
        ];

        // Handle publishing state changes
        if ($validatedData['status'] === 'published' && $post->status !== 'published') {
            // First time publishing
            $postPayload['published_at'] = now();
            $postPayload['published_by'] = Auth::id();
        } elseif ($validatedData['status'] !== 'published' && $post->status === 'published') {
            // Unpublishing - clear published fields
            $postPayload['published_at'] = null;
            $postPayload['published_by'] = null;
        }

        DB::transaction(function () use ($request, $post, $validatedData, $postPayload) {
            $post->update($postPayload);

            Log::info('Attempting to sync tags for post update.', ['post_id' => $post->id, 'tag_ids' => $request->input('tag_ids')]);
            if ($request->filled('tag_ids') && is_array($request->input('tag_ids'))) {
                $post->tags()->sync($request->input('tag_ids'));
                Log::info('Tags synced for update.', ['tag_ids' => $request->input('tag_ids')]);
            } else {
                $post->tags()->sync([]);
                Log::info('No tags provided for update or invalid format, detaching all tags.');
            }

            Log::info('Attempting to sync categories for post update.', ['post_id' => $post->id, 'category_ids' => $request->input('category_ids')]);
            if ($request->filled('category_ids') && is_array($request->input('category_ids'))) {
                $post->categories()->sync($request->input('category_ids'));
                Log::info('Categories synced for update.', ['category_ids' => $request->input('category_ids')]);
            } else {
                $post->categories()->sync([]);
                Log::info('No categories provided for update or invalid format, detaching all categories.');
            }
        });

        return redirect()->route('admin.posts.index')->with('success', 'Post updated successfully.');
    }

    public function destroy($id, Request $request)
    {
        $this->checkPermission('delete-posts');
        $tab = $request->get('tab', 'all');
        $post = Post::findOrFail($id);
        if (! $post->trashed()) {
            $post->delete();
        }
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post moved to trash successfully.');
    }

    public function forceDelete($id, Request $request)
    {
        $this->checkPermission('delete-posts');
        $tab = $request->get('tab', 'all');
        $post = Post::withTrashed()->findOrFail($id);
        DB::transaction(function () use ($post) {
            $post->tags()->detach();
            $post->categories()->detach();
            $post->contentBlocks()->delete();
            $post->forceDelete();
        });
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post permanently deleted.');
    }

    public function restore($id, Request $request)
    {
        $this->checkPermission('edit-posts');
        $tab = $request->get('tab', 'all');
        $post = Post::withTrashed()->findOrFail($id);
        $post->restore();
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post restored successfully.');
    }

    public function draft($id, Request $request)
    {
        $this->checkPermission('edit-posts');
        $tab = $request->get('tab', 'all');
        $post = Post::withTrashed()->findOrFail($id);
        if ($post->trashed()) {
            $post->restore();
        }
        $post->update([
            'status' => 'draft',
            'published_at' => null,
            'published_by' => null,
        ]);
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post moved to draft.');
    }

    public function publish($id, Request $request)
    {
        $this->checkPermission('edit-posts');
        $tab = $request->get('tab', 'all');
        $post = Post::withTrashed()->findOrFail($id);
        if ($post->trashed()) {
            $post->restore();
        }
        $post->update([
            'status' => 'published',
            'published_at' => now(),
            'published_by' => Auth::id(),
        ]);
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post published successfully.');
    }

    public function bulkAction(Request $request)
    {
        $this->checkPermission('edit-posts');
        $action = $request->input('action');
        $ids = $request->input('ids', []);
        $tab = $request->input('tab', 'all');

        if (!is_array($ids) || empty($ids)) {
            return back()->withErrors(['error' => 'No posts selected.']);
        }

        try {
            foreach ($ids as $id) {
                $post = Post::withTrashed()->find($id);
                if (!$post) continue;

                if ($action === 'delete') {
                    if (!$post->trashed()) $post->delete();
                } elseif ($action === 'restore') {
                    if ($post->trashed()) $post->restore();
                } elseif ($action === 'draft') {
                    $post->update([
                        'status' => 'draft',
                        'published_at' => null,
                        'published_by' => null,
                    ]);
                } elseif ($action === 'delete_permanently') {
                    $post->forceDelete();
                } elseif ($action === 'publish') {
                    $post->update([
                        'status' => 'published',
                        'published_at' => now(),
                        'published_by' => Auth::id(),
                    ]);
                } elseif ($action === 'duplicate') {
                    // Duplicate post
                    $original = Post::with(['tags', 'categories'])->find($id);
                    if ($original) {
                        $baseTitle = $original->title . ' Copy';
                        $baseSlug = Str::slug($baseTitle);
                        $slug = $baseSlug;
                        $count = 1;
                        while (Post::where('slug', $slug)->exists()) {
                            $slug = $baseSlug . '-' . $count++;
                        }
                        $postCopy = Post::create([
                            'title' => $baseTitle,
                            'slug' => $slug,
                            'user_id' => Auth::id(),
                            'status' => 'draft',
                            'created_by' => Auth::id(),
                        ]);
                        $postCopy->tags()->sync($original->tags->pluck('id')->toArray());
                        $postCopy->categories()->sync($original->categories->pluck('id')->toArray());
                    }
                }
            }
            return redirect()->route('admin.posts.index', ['tab' => $tab])
                ->with('success', 'Bulk action completed.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Bulk action failed: ' . $e->getMessage()]);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        $this->checkPermission('edit-posts');
        $validated = $request->validate([
            'status' => 'required|in:draft,published,trash',
        ]);
        $status = $validated['status'];
        $payload = ['status' => $status];

        $post = Post::withTrashed()->findOrFail($id);

        if ($status === 'published') {
            $payload['published_at'] = now();
            $payload['published_by'] = Auth::id();
            $post->update($payload);
        } elseif ($status === 'draft') {
            $payload['published_at'] = null;
            $payload['published_by'] = null;
            $post->update($payload);
        } elseif ($status === 'trash') {
            $payload['published_at'] = null;
            $payload['published_by'] = null;
            $post->update($payload);
            $post->delete(); // soft delete
        }

        $tab = $request->get('tab', 'all');
        return redirect()->route('admin.posts.index', ['tab' => $tab])->with('success', 'Post status updated.');
    }

    /**
     * Show trashed posts
     */
    public function trash()
    {
        $this->checkPermission('view-posts');

        $posts = Post::onlyTrashed()
            ->with(['user', 'createdBy', 'updatedBy', 'publishedBy'])
            ->orderBy('deleted_at', 'desc')
            ->paginate(15);

        return Inertia::render('Admin/Posts/Trash', [
            'posts' => $posts
        ]);
    }

    /**
     * Duplicate a post and its tags and categories.
     */
    public function duplicate($id, Request $request)
    {
        $this->checkPermission('create-posts');
        $original = Post::with(['tags', 'categories'])->findOrFail($id);

        // Generate a unique slug and title
        $baseTitle = $original->title . ' Copy';
        $baseSlug = Str::slug($baseTitle);
        $slug = $baseSlug;
        $count = 1;
        while (Post::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $count++;
        }

        $newPost = DB::transaction(function () use ($original, $slug, $baseTitle) {
            $post = Post::create([
                'title' => $baseTitle,
                'slug' => $slug,
                'user_id' => Auth::id(),
                'status' => 'draft',
                'created_by' => Auth::id(),
            ]);
            // Duplicate tags and categories
            $post->tags()->sync($original->tags->pluck('id')->toArray());
            $post->categories()->sync($original->categories->pluck('id')->toArray());
            return $post;
        });

        return redirect()->route('admin.posts.index')->with('success', 'Post duplicated successfully.');
    }

    public function savePageBuilder(Request $request, $id)
    {
        $this->checkPermission('edit-posts');
        $post = Post::findOrFail($id);
        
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
                    'model_type' => Post::class,
                    'model_id' => $post->id,
                    'title' => $post->title,
                    'slug' => $post->slug,
                    'content' => $elements,
                    'settings' => [],
                    'status' => 'draft',
                    'created_by' => Auth::id(),
                    'updated_by' => Auth::id(),
                ]
            );

            return response()->json([
                'success' => true,
                'message' => 'Post builder data saved successfully',
                'data' => $pageBuilderData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error saving post builder data: ' . $e->getMessage()
            ], 500);
        }
    }
}
