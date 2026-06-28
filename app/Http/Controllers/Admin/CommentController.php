<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\ContentType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class CommentController extends Controller
{
    /**
     * List all comments with filters.
     */
    public function index(Request $request): Response
    {
        $query = Comment::with([
            'contentType:id,name,api_id',
            'user:id,name',
            'approvedBy:id,name',
            'rejectedBy:id,name',
        ]);

        // Status filter / tab
        $tab = $request->input('tab', 'all');
        if ($tab !== 'all') {
            $query->where('status', $tab);
        }

        // Search body / author name / email
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('body', 'like', "%{$search}%")
                  ->orWhere('author_name', 'like', "%{$search}%")
                  ->orWhere('author_email', 'like', "%{$search}%");
            });
        }

        // Filter by content type
        if ($ctId = $request->input('content_type_id')) {
            $query->where('content_type_id', $ctId);
        }

        // Date range
        if ($from = $request->input('from')) {
            $query->whereDate('created_at', '>=', $from);
        }
        if ($to = $request->input('to')) {
            $query->whereDate('created_at', '<=', $to);
        }

        $comments = $query->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        // Tab counts
        $tabCounts = [
            'all'      => Comment::count(),
            'pending'  => Comment::pending()->count(),
            'approved' => Comment::approved()->count(),
            'rejected' => Comment::rejected()->count(),
            'spam'     => Comment::spam()->count(),
        ];

        $contentTypes = ContentType::select('id', 'name', 'api_id')->orderBy('name')->get();

        return Inertia::render('Admin/Comments/Index', [
            'comments'     => $comments,
            'tabCounts'    => $tabCounts,
            'contentTypes' => $contentTypes,
            'filters'      => $request->only(['tab', 'search', 'content_type_id', 'from', 'to', 'per_page']),
        ]);
    }

    /**
     * Approve a comment.
     */
    public function approve(Comment $comment)
    {
        $comment->approve(Auth::id());
        return back()->with('success', 'Comment approved.');
    }

    /**
     * Reject a comment.
     */
    public function reject(Request $request, Comment $comment)
    {
        $request->validate(['reason' => 'nullable|string|max:500']);
        $comment->reject(Auth::id(), $request->input('reason'));
        return back()->with('success', 'Comment rejected.');
    }

    /**
     * Mark a comment as spam.
     */
    public function spam(Comment $comment)
    {
        $comment->markAsSpam(Auth::id());
        return back()->with('success', 'Comment marked as spam.');
    }

    /**
     * Pin or unpin a comment.
     */
    public function togglePin(Comment $comment)
    {
        $comment->update(['is_pinned' => !$comment->is_pinned]);
        return back()->with('success', $comment->is_pinned ? 'Comment pinned.' : 'Comment unpinned.');
    }

    /**
     * Soft-delete a comment.
     */
    public function destroy(Comment $comment)
    {
        $comment->delete();
        return back()->with('success', 'Comment deleted.');
    }

    /**
     * Post an admin reply to a comment (auto-approved).
     */
    public function reply(Request $request, Comment $comment)
    {
        $request->validate(['body' => 'required|string|min:2|max:2000']);

        $admin = Auth::user();

        $reply = Comment::create([
            'content_type_id' => $comment->content_type_id,
            'entry_id'        => $comment->entry_id,
            'parent_id'       => $comment->id,
            'user_id'         => $admin->id,
            'author_name'     => $admin->name,
            'author_email'    => $admin->email,
            'body'            => strip_tags($request->body),
            'status'          => 'approved',
            'approved_by'     => $admin->id,
            'approved_at'     => now(),
            'ip_address'      => $request->ip(),
            'user_agent'      => substr($request->userAgent() ?? '', 0, 500),
        ]);

        return back()->with('success', 'Reply posted successfully.');
    }

    /**
     * Bulk actions: approve, reject, spam, delete.
     */
    public function bulk(Request $request)
    {
        $request->validate([
            'action' => 'required|in:approve,reject,spam,delete',
            'ids'    => 'required|array|min:1',
            'ids.*'  => 'integer|exists:comments,id',
            'reason' => 'nullable|string|max:500',
        ]);

        $comments = Comment::whereIn('id', $request->ids)->get();
        $adminId  = Auth::id();

        foreach ($comments as $comment) {
            match ($request->action) {
                'approve' => $comment->approve($adminId),
                'reject'  => $comment->reject($adminId, $request->input('reason')),
                'spam'    => $comment->markAsSpam($adminId),
                'delete'  => $comment->delete(),
            };
        }

        $count = $comments->count();
        return back()->with('success', "{$count} comment(s) {$request->action}d successfully.");
    }
}
