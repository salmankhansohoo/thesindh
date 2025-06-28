<?php

namespace App\Http\Controllers\Examples;

use App\Http\Controllers\Controller;
use App\Models\Post;
use App\Models\Permission;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;

/**
 * Example Controller showing the new permission checking trait.
 */
class PermissionExampleWithTrait extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'posts';

    /**
     * Display a listing of posts.
     */
    public function index()
    {
        // Check for a single permission
        $this->checkPermission('view');

        $posts = Post::paginate(10);

        return view('posts.index', ['posts' => $posts]);
    }

    /**
     * Show the form for creating a new post.
     */
    public function create()
    {
        // Check for a single permission
        $this->checkPermission('create');

        return view('posts.create');
    }

    /**
     * Store a newly created post.
     */
    public function store(Request $request)
    {
        // Check for multiple permissions (user needs to have at least one)
        $this->checkPermission(['create', 'edit']);

        // Post creation logic
        $post = Post::create($request->validated());

        return redirect()->route('posts.show', $post);
    }

    /**
     * Display the specified post.
     */
    public function show(Post $post)
    {
        // Check for 'view' permission for 'posts'
        $this->checkPermission('view');

        return view('posts.show', ['post' => $post]);
    }

    /**
     * Show the form for editing a post.
     */
    public function edit(Post $post)
    {
        // Check for 'edit' permission
        $this->checkPermission('edit');

        return view('posts.edit', ['post' => $post]);
    }

    /**
     * Update the specified post.
     */
    public function update(Request $request, Post $post)
    {
        // Check for 'edit' permission
        $this->checkPermission('edit');

        $post->update($request->validated());

        return redirect()->route('posts.show', $post);
    }

    /**
     * Remove the specified post.
     */
    public function destroy(Post $post)
    {
        // Check for 'delete' permission
        $this->checkPermission('delete');

        $post->delete();

        return redirect()->route('posts.index');
    }

    /**
     * Publish the post.
     */
    public function publish(Post $post)
    {
        // For custom permissions not following the standard {verb}-{resource} pattern
        $this->authorizeAction('publish-posts');

        $post->update(['status' => 'published']);

        return redirect()->route('posts.show', $post);
    }

    /**
     * Approve comments on a post.
     */
    public function approveComments(Post $post)
    {
        // Using the authorizeAction method with a specific resource
        $this->authorizeAction('moderate', 'comments');

        // Approve comments logic

        return redirect()->route('posts.show', $post);
    }
}
