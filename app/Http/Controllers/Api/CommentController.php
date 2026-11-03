<?php

namespace App\Http\Controllers\Api;

use App\Services\Entries\EntryTable;
use App\Http\Concerns\ValidatesApiRequests;
use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\ContentType;
use App\Services\ContentManagerPublicChatPolicy;
use App\Services\PublicEntryVisibility;
use App\Services\TableSchema;
use App\Services\Validation\RuleSets\CommentRuleSet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CommentController extends Controller
{
    use ValidatesApiRequests;

    /**
     * Get approved top-level comments (with their approved replies) for an entry.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $this->validateApiRequest(
            $request,
            CommentRuleSet::index(),
            [],
            CommentRuleSet::attributes(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        if (! $this->publicEntry((int) $validated['content_type_id'], (int) $validated['entry_id'])) {
            return $this->unavailable();
        }

        $comments = Comment::with([
            'user:id,name',
            'replies.user:id,name',
        ])->where('content_type_id', $validated['content_type_id'])
          ->where(EntryTable::shared() ? 'shared_entry_id' : 'entry_id', $validated['entry_id'])
          ->approved()
          ->topLevel()
          ->orderByDesc('is_pinned')
          ->orderBy('created_at')
          ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data'  => $this->transformComments($comments->items()),
            'meta'  => [
                'total'        => $comments->total(),
                'current_page' => $comments->currentPage(),
                'last_page'    => $comments->lastPage(),
            ],
        ]);
    }

    /**
     * Submit a new comment.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateApiRequest(
            $request,
            CommentRuleSet::store(),
            [],
            CommentRuleSet::attributes(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        // Only entries visitors can see, and only where comments are switched on.
        $target = $this->publicEntry((int) $validated['content_type_id'], (int) $validated['entry_id']);
        if (! $target) {
            return $this->unavailable();
        }

        [$contentType, $entry] = $target;
        if (! app(ContentManagerPublicChatPolicy::class)->shouldAllowCommentsForEntry($contentType, $entry)) {
            return response()->json([
                'success' => false,
                'message' => __('validation.custom.comment.closed'),
                'errors' => ['entry_id' => [__('validation.custom.comment.closed')]],
            ], 403);
        }

        if ($request->parent_id) {
            $parent = Comment::find($request->parent_id);
            if (! $parent || $parent->content_type_id != $request->content_type_id || $parent->{EntryTable::shared() ? 'shared_entry_id' : 'entry_id'} != $request->entry_id) {
                return response()->json([
                    'success' => false,
                    'message' => __('validation.custom.parent_id.invalid'),
                    'errors' => ['parent_id' => [__('validation.custom.parent_id.invalid')]],
                ], 422);
            }
        }

        $duplicate = Comment::where('ip_address', $request->ip())
            ->where('body', $request->body)
            ->where('created_at', '>=', now()->subMinutes(10))
            ->exists();

        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => __('validation.custom.body.duplicate'),
                'errors' => ['body' => [__('validation.custom.body.duplicate')]],
            ], 429);
        }

        $authUser = auth()->user();
        $isAdmin  = $authUser && $authUser->hasAnyRole(['super-admin', 'admin', 'editor']);

        $comment = Comment::create([
            'content_type_id' => $validated['content_type_id'],
            'entry_id'        => $validated['entry_id'],
            'shared_entry_id' => EntryTable::shared() ? $validated['entry_id'] : null,
            'parent_id'       => $validated['parent_id'] ?? null,
            'user_id'         => $authUser?->id,
            'author_name'     => strip_tags($authUser ? $authUser->name : ($validated['author_name'] ?? '')),
            'author_email'    => $authUser ? $authUser->email : ($validated['author_email'] ?? ''),
            'author_website'  => $validated['author_website'] ?? null,
            'body'            => strip_tags($validated['body']),
            'status'          => $isAdmin ? 'approved' : 'pending',
            'approved_by'     => $isAdmin ? $authUser->id : null,
            'approved_at'     => $isAdmin ? now() : null,
            'ip_address'      => $request->ip(),
            'user_agent'      => substr($request->userAgent() ?? '', 0, 500),
        ]);

        $message = $isAdmin
            ? __('validation.custom.comment.posted')
            : __('validation.custom.comment.submitted');

        return response()->json([
            'success' => true,
            'message' => $message,
            'comment' => [
                'id'          => $comment->id,
                'author_name' => $comment->author_name,
                'body'        => $comment->body,
                'status'      => $comment->status,
                'created_at'  => $comment->created_at,
            ],
        ], 201);
    }

    /**
     * Like or unlike a comment (toggle by IP).
     */
    public function like(Request $request, Comment $comment): JsonResponse
    {
        if ($comment->status !== 'approved') {
            return response()->json(['error' => 'Comment not found.'], 404);
        }

        $ip         = $request->ip();
        $identifier = $ip;
        $type       = 'ip';

        $exists = DB::table('comment_likes')
            ->where('comment_id', $comment->id)
            ->where('identifier', $identifier)
            ->where('identifier_type', $type)
            ->exists();

        if ($exists) {
            DB::table('comment_likes')
                ->where('comment_id', $comment->id)
                ->where('identifier', $identifier)
                ->where('identifier_type', $type)
                ->delete();

            $comment->decrement('likes_count');
            $liked = false;
        } else {
            DB::table('comment_likes')->insertOrIgnore([
                'comment_id'      => $comment->id,
                'identifier'      => $identifier,
                'identifier_type' => $type,
                'created_at'      => now(),
                'updated_at'      => now(),
            ]);
            $comment->increment('likes_count');
            $liked = true;
        }

        return response()->json([
            'liked'       => $liked,
            'likes_count' => $comment->fresh()->likes_count,
        ]);
    }

    private function transformComments(array $comments): array
    {
        return array_map(function (Comment $c) {
            return [
                'id'          => $c->id,
                'author_name' => $c->display_name,
                'author_website' => $c->author_website,
                'body'        => $c->body,
                'likes_count' => $c->likes_count,
                'is_pinned'   => $c->is_pinned,
                'created_at'  => $c->created_at,
                'edited_at'   => $c->edited_at,
                'replies'     => $this->transformComments($c->replies->all()),
            ];
        }, $comments);
    }

    /**
     * The content type and entry a comment belongs to, when visitors can see that entry
     * (published, not trashed, publish date reached, author not hidden); null otherwise.
     *
     * @return array{0: ContentType, 1: object}|null
     */
    private function publicEntry(int $contentTypeId, int $entryId): ?array
    {
        $contentType = ContentType::find($contentTypeId);

        if (! $contentType || ! TableSchema::hasTable($contentType->table_name)) {
            return null;
        }

        $table = $contentType->table_name;
        $entry = app(PublicEntryVisibility::class)->apply(app(EntryTable::class)->query($table), $table)
            ->where("{$table}.id", $entryId)
            ->first();

        return $entry ? [$contentType, $entry] : null;
    }

    private function unavailable(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => __('validation.custom.comment.unavailable'),
            'errors' => ['entry_id' => [__('validation.custom.comment.unavailable')]],
        ], 404);
    }
}
