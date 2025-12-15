<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\User;
use App\Events\MessageSent;
use App\Events\UserTyping;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class ChatController extends Controller
{
    /**
     * Send a message from frontend
     */
    public function sendMessage(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'message' => 'required|string|max:5000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Find or create conversation by email
            // Only find open conversations - if previous conversation is closed, create a new one
            $conversation = ChatConversation::where('email', $request->email)
                ->where('status', '!=', 'closed')
                ->first();
            
            if (!$conversation) {
                // No open conversation exists, create a new one
                $conversation = ChatConversation::create([
                    'email' => $request->email,
                    'name' => $request->name,
                    'status' => 'open',
                    'last_message_at' => now(),
                ]);
            } else {
                // Update name if it has changed
                if ($conversation->name !== $request->name) {
                    $conversation->update(['name' => $request->name]);
                }
            }

            // Create message
            $chatMessage = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'message' => $request->message,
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
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        // Only return open conversations (not closed ones) when checking by email
        // This allows users to start a new conversation if their previous one was ended
        $conversation = ChatConversation::where('email', $request->email)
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
            $query->where('slug', 'Super Admin')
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
        $validator = Validator::make($request->all(), [
            'conversation_id' => 'required|integer|exists:chat_conversations,id',
            'sender_type' => 'required|in:user,admin',
            'is_typing' => 'required|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        // Broadcast typing indicator
        broadcast(new UserTyping(
            $request->conversation_id,
            $request->sender_type,
            $request->is_typing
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
        $conversation = ChatConversation::findOrFail($conversationId);
        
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
        $validator = Validator::make($request->all(), [
            'rating' => 'required|integer|min:1|max:5',
            'review' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $conversation = ChatConversation::findOrFail($conversationId);
        
        $conversation->update([
            'rating' => $request->rating,
            'review' => $request->review,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Review submitted successfully',
        ]);
    }
}
