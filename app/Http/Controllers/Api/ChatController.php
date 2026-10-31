<?php

namespace App\Http\Controllers\Api;

use App\Http\Concerns\ValidatesApiRequests;
use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\User;
use App\Events\MessageSent;
use App\Events\UserTyping;
use App\Services\Validation\RuleSets\ChatRuleSet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Cookie;

class ChatController extends Controller
{
    use ValidatesApiRequests;

    /**
     * httpOnly cookie holding the visitor's chat token (see ownsConversation).
     */
    private const TOKEN_COOKIE = 'chat_token';

    /**
     * Send a message from frontend
     */
    public function sendMessage(Request $request)
    {
        $validated = $this->validateApiRequest(
            $request,
            ChatRuleSet::sendMessage(),
            [],
            ChatRuleSet::attributes(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        try {
            DB::beginTransaction();

            // Continue this browser's open conversation (proven by its token), or start a new one.
            // An email alone never joins an existing conversation.
            $conversation = $this->ownedOpenConversation($request);
            $newToken = null;

            if (!$conversation) {
                $newToken = Str::random(48);
                $conversation = ChatConversation::create([
                    'email' => $validated['email'],
                    'name' => $validated['name'],
                    'status' => 'open',
                    'last_message_at' => now(),
                ]);
                $conversation->forceFill(['access_token_hash' => hash('sha256', $newToken)])->save();
            } else {
                // Update name if it has changed
                if ($conversation->name !== $validated['name']) {
                    $conversation->update(['name' => $validated['name']]);
                }
            }

            // Create message
            $chatMessage = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'message' => $validated['message'],
                'sender_type' => 'user',
                'sender_id' => null,
                'is_read' => false,
            ]);

            // Update conversation last message time
            $conversation->update(['last_message_at' => now()]);

            DB::commit();

            // Check if any admin is available (online in last 5 minutes)
            $adminAvailable = $this->checkAdminAvailability();

            // Broadcast the message event (include sender so user sees their own message).
            // The message is already saved, so a real-time server outage must not fail the request.
            try {
                broadcast(new MessageSent($chatMessage));
            } catch (\Throwable $e) {
                report($e);
            }

            $response = response()->json([
                'success' => true,
                'message' => 'Message sent successfully',
                'data' => [
                    'conversation_id' => $conversation->id,
                    'message_id' => $chatMessage->id,
                    'admin_available' => $adminAvailable,
                ],
            ]);

            return $newToken ? $response->withCookie($this->tokenCookie($request, $newToken)) : $response;
        } catch (\Exception $e) {
            DB::rollBack();
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Failed to send message',
            ], 500);
        }
    }

    /**
     * Get conversation by ID (from route) or email (from query string)
     * Supports both: /api/chat/conversation/{id} and /api/chat/conversation?email=...
     */
    public function getConversation(Request $request, $id = null)
    {
        // If ID is provided in route, use it
        if ($id) {
            $validated = $this->validateApiRequest(
                $request,
                ChatRuleSet::conversationById(),
                [],
                ChatRuleSet::attributes(),
            );

            if ($validated instanceof JsonResponse) {
                return $validated;
            }

            $conversation = ChatConversation::where('id', $id)
                ->with(['messages' => function ($query) {
                    $query->orderBy('created_at', 'asc');
                }])
                ->first();

            if (!$conversation) {
                return response()->json([
                    'success' => false,
                    'message' => 'Conversation not found',
                ], 404);
            }

            if ($denied = $this->denyUnlessConversationOwner($request, $conversation)) {
                return $denied;
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'id' => $conversation->id,
                    'name' => $conversation->name,
                    'email' => $conversation->email,
                    'status' => $conversation->status,
                    'messages' => $conversation->messages->map(function ($message) use ($conversation) {
                        return [
                            'id' => $message->id,
                            'message' => $message->message,
                            'sender_type' => $message->sender_type,
                            'sender_name' => $message->sender_type === 'admin' && $message->sender ? $message->sender->name : $conversation->name,
                            'created_at' => $message->created_at->toISOString(),
                        ];
                    }),
                ],
            ]);
        }

        // Otherwise return this browser's open conversation (its token cookie), if any.
        // Any email in the query string is ignored: it proves nothing.
        $conversation = $this->ownedOpenConversation($request)?->load(['messages' => function ($query) {
            $query->orderBy('created_at', 'asc');
        }]);

        if (!$conversation) {
            return response()->json([
                'success' => true,
                'data' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $conversation->id,
                'name' => $conversation->name,
                'email' => $conversation->email,
                'status' => $conversation->status,
                'messages' => $conversation->messages->map(function ($message) use ($conversation) {
                    return [
                        'id' => $message->id,
                        'message' => $message->message,
                        'sender_type' => $message->sender_type,
                        'sender_name' => $message->sender_type === 'admin' && $message->sender ? $message->sender->name : $conversation->name,
                        'created_at' => $message->created_at->toISOString(),
                    ];
                }),
            ],
        ]);
    }

    /**
     * Check if any admin is available (online)
     */
    private function checkAdminAvailability(): bool
    {
        // Check if any admin user has been active in the last 5 minutes
        // This is a simple check - you can enhance this with presence channels or session tracking
        $recentAdmins = User::whereHas('roles', function ($query) {
            $query->where('slug', 'super-admin')
                ->orWhere('slug', 'Admin');
        })
        ->where('updated_at', '>=', now()->subMinutes(5))
        ->exists();

        // Also check cache for active admin sessions (if using presence channels)
        $activeAdmins = Cache::get('active_admins', 0);
        
        return $recentAdmins || $activeAdmins > 0;
    }

    /**
     * Send typing indicator
     */
    public function sendTyping(Request $request)
    {
        $validated = $this->validateApiRequest(
            $request,
            ChatRuleSet::typing(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        // Admins type from the admin inbox; the public endpoint only speaks for visitors.
        if ($validated['sender_type'] !== 'user') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $conversation = ChatConversation::find($validated['conversation_id']);
        if (! $conversation) {
            return response()->json([
                'success' => false,
                'message' => 'Conversation not found',
            ], 404);
        }

        if ($denied = $this->denyUnlessConversationOwner($request, $conversation)) {
            return $denied;
        }

        // Broadcast typing indicator (best effort)
        try {
            broadcast(new UserTyping(
                $validated['conversation_id'],
                $validated['sender_type'],
                $validated['is_typing']
            ))->toOthers();
        } catch (\Throwable $e) {
            report($e);
        }

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * End a conversation (from frontend)
     */
    public function endConversation(Request $request, $conversationId)
    {
        $validated = $this->validateApiRequest(
            $request,
            ChatRuleSet::endConversation(),
            [],
            ChatRuleSet::attributes(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        $conversation = ChatConversation::findOrFail($conversationId);

        if ($denied = $this->denyUnlessConversationOwner($request, $conversation)) {
            return $denied;
        }
        
        $conversation->update([
            'status' => 'closed',
            'ended_at' => now(),
            'ended_by' => null, // User ended it (no user ID for frontend)
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Conversation ended successfully',
        ]);
    }

    /**
     * Submit a review for a conversation (from frontend)
     */
    public function submitReview(Request $request, $conversationId)
    {
        $validated = $this->validateApiRequest(
            $request,
            ChatRuleSet::review(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        $conversation = ChatConversation::findOrFail($conversationId);

        if ($denied = $this->denyUnlessConversationOwner($request, $conversation)) {
            return $denied;
        }
        
        $conversation->update([
            'rating' => $validated['rating'],
            'review' => $validated['review'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Review submitted successfully',
        ]);
    }

    /**
     * Ensure the requester owns the conversation: their browser holds its token.
     */
    private function denyUnlessConversationOwner(Request $request, ChatConversation $conversation): ?JsonResponse
    {
        if (! $this->ownsConversation($request, $conversation)) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        return null;
    }

    private function ownsConversation(Request $request, ChatConversation $conversation): bool
    {
        $token = $request->cookie(self::TOKEN_COOKIE);

        return is_string($token) && $token !== '' && $conversation->access_token_hash
            && hash_equals($conversation->access_token_hash, hash('sha256', $token));
    }

    private function ownedOpenConversation(Request $request): ?ChatConversation
    {
        $token = $request->cookie(self::TOKEN_COOKIE);

        if (! is_string($token) || $token === '') {
            return null;
        }

        return ChatConversation::where('access_token_hash', hash('sha256', $token))
            ->where('status', '!=', 'closed')
            ->latest()
            ->first();
    }

    private function tokenCookie(Request $request, string $token): Cookie
    {
        return cookie(self::TOKEN_COOKIE, $token, 60 * 24 * 30, '/', null, $request->isSecure(), true, false, 'lax');
    }
}
