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

class ChatController extends Controller
{
    use ValidatesApiRequests;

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

            // Find or create conversation by email
            // Only find open conversations - if previous conversation is closed, create a new one
            $conversation = ChatConversation::where('email', $validated['email'])
                ->where('status', '!=', 'closed')
                ->first();
            
            if (!$conversation) {
                // No open conversation exists, create a new one
                $conversation = ChatConversation::create([
                    'email' => $validated['email'],
                    'name' => $validated['name'],
                    'status' => 'open',
                    'last_message_at' => now(),
                ]);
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

            // Broadcast the message event (include sender so user sees their own message)
            broadcast(new MessageSent($chatMessage));

            return response()->json([
                'success' => true,
                'message' => 'Message sent successfully',
                'data' => [
                    'conversation_id' => $conversation->id,
                    'message_id' => $chatMessage->id,
                    'admin_available' => $adminAvailable,
                ],
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to send message',
                'error' => $e->getMessage(),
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

            if ($denied = $this->denyUnlessConversationOwner($conversation, $validated['email'])) {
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

        // Otherwise, check for email in query string (for initial chat lookup)
        $validated = $this->validateApiRequest(
            $request,
            ChatRuleSet::lookupByEmail(),
            [],
            ChatRuleSet::attributes(),
        );

        if ($validated instanceof JsonResponse) {
            return $validated;
        }

        // Only return open conversations (not closed ones) when checking by email
        // This allows users to start a new conversation if their previous one was ended
        $conversation = ChatConversation::where('email', $validated['email'])
            ->where('status', '!=', 'closed') // Only get open/pending conversations
            ->with(['messages' => function ($query) {
                $query->orderBy('created_at', 'asc');
            }])
            ->orderBy('created_at', 'desc') // Get the most recent open conversation
            ->first();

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

        if ($validated['sender_type'] === 'user') {
            $conversation = ChatConversation::find($validated['conversation_id']);
            if (! $conversation) {
                return response()->json([
                    'success' => false,
                    'message' => 'Conversation not found',
                ], 404);
            }

            if ($denied = $this->denyUnlessConversationOwner($conversation, $validated['email'] ?? null)) {
                return $denied;
            }
        }

        // Broadcast typing indicator
        broadcast(new UserTyping(
            $validated['conversation_id'],
            $validated['sender_type'],
            $validated['is_typing']
        ))->toOthers();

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

        if ($denied = $this->denyUnlessConversationOwner($conversation, $validated['email'])) {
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

        if ($denied = $this->denyUnlessConversationOwner($conversation, $validated['email'])) {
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
     * Ensure the requester owns the conversation (matched by email).
     */
    private function denyUnlessConversationOwner(ChatConversation $conversation, ?string $email): ?JsonResponse
    {
        if (! $email || strcasecmp($conversation->email, $email) !== 0) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        return null;
    }
}
