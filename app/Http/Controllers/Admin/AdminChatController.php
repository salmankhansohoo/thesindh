<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\User;
use App\Events\MessageSent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class AdminChatController extends Controller
{
    /**
     * Display chat management page
     */
    public function index(): Response
    {
        // Mark admin as active
        $this->markAdminAsActive();
        $conversations = ChatConversation::with(['assignedTo', 'latestMessage'])
            ->orderBy('last_message_at', 'desc')
            ->get()
            ->map(function ($conversation) {
                return [
                    'id' => $conversation->id,
                    'name' => $conversation->name,
                    'email' => $conversation->email,
                    'status' => $conversation->status,
                    'assigned_to' => $conversation->assignedTo ? [
                        'id' => $conversation->assignedTo->id,
                        'name' => $conversation->assignedTo->name,
                    ] : null,
                    'unread_count' => $conversation->unreadCount(),
                    'last_message' => $conversation->latestMessage ? [
                        'message' => $conversation->latestMessage->message,
                        'created_at' => $conversation->latestMessage->created_at->toISOString(),
                    ] : null,
                    'last_message_at' => $conversation->last_message_at?->toISOString(),
                ];
            });

        return Inertia::render('Admin/Chat/Index', [
            'conversations' => $conversations,
        ]);
    }

    /**
     * Get messages for a conversation
     */
    public function getMessages($conversationId)
    {
        // Mark admin as active
        $this->markAdminAsActive();
        $conversation = ChatConversation::with(['messages.sender'])
            ->findOrFail($conversationId);

        // Mark user messages as read
        ChatMessage::where('conversation_id', $conversationId)
            ->where('sender_type', 'user')
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $messages = $conversation->messages->map(function ($message) use ($conversation) {
            return [
                'id' => $message->id,
                'message' => $message->message,
                'sender_type' => $message->sender_type,
                'sender_name' => $message->sender_type === 'admin' && $message->sender 
                    ? $message->sender->name 
                    : $conversation->name,
                'created_at' => $message->created_at->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'conversation' => [
                    'id' => $conversation->id,
                    'name' => $conversation->name,
                    'email' => $conversation->email,
                    'status' => $conversation->status,
                ],
                'messages' => $messages,
            ],
        ]);
    }

    /**
     * Send a reply from admin
     */
    public function sendReply(Request $request, $conversationId)
    {
        $validator = Validator::make($request->all(), [
            'message' => 'required|string|max:5000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $conversation = ChatConversation::findOrFail($conversationId);

        $chatMessage = ChatMessage::create([
            'conversation_id' => $conversation->id,
            'message' => $request->message,
            'sender_type' => 'admin',
            'sender_id' => Auth::id(),
            'is_read' => true,
        ]);

        $conversation->update([
            'last_message_at' => now(),
            'assigned_to' => Auth::id(), // Auto-assign to admin who replies
        ]);

        // Broadcast the message event (include sender so admin sees their own message)
        broadcast(new MessageSent($chatMessage));

        return response()->json([
            'success' => true,
            'message' => 'Reply sent successfully',
            'data' => [
                'id' => $chatMessage->id,
                'message' => $chatMessage->message,
                'sender_type' => $chatMessage->sender_type,
                'sender_name' => Auth::user()->name,
                'created_at' => $chatMessage->created_at->toISOString(),
            ],
        ]);
    }

    /**
     * Assign conversation to admin
     */
    public function assign(Request $request, $conversationId)
    {
        $validator = Validator::make($request->all(), [
            'admin_id' => 'nullable|exists:users,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $conversation = ChatConversation::findOrFail($conversationId);
        $conversation->update([
            'assigned_to' => $request->admin_id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Conversation assigned successfully',
        ]);
    }

    /**
     * Update conversation status
     */
    public function updateStatus(Request $request, $conversationId)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:open,closed,pending',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $conversation = ChatConversation::findOrFail($conversationId);
        $conversation->update(['status' => $request->status]);

        return response()->json([
            'success' => true,
            'message' => 'Status updated successfully',
        ]);
    }

    /**
     * Mark admin as active (online)
     */
    private function markAdminAsActive(): void
    {
        if (Auth::check()) {
            $adminId = Auth::id();
            $cacheKey = "admin_active_{$adminId}";
            
            // Cache admin as active for 5 minutes
            Cache::put($cacheKey, true, now()->addMinutes(5));
            
            // Update active admins count
            $activeAdmins = Cache::remember('active_admins', now()->addMinutes(5), function () {
                return User::whereHas('roles', function ($query) {
                    $query->where('slug', 'super-admin')
                        ->orWhere('slug', 'Admin');
                })
                ->where('updated_at', '>=', now()->subMinutes(5))
                ->count();
            });
            
            Cache::put('active_admins', max($activeAdmins, 1), now()->addMinutes(5));
        }
    }

    /**
     * End a conversation
     */
    public function endConversation(Request $request, $conversationId)
    {
        $conversation = ChatConversation::findOrFail($conversationId);
        
        $conversation->update([
            'status' => 'closed',
            'ended_at' => now(),
            'ended_by' => Auth::id(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Conversation ended successfully',
        ]);
    }

    /**
     * Submit a review for a conversation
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
