<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ChatConversation extends Model
{
    protected $fillable = [
        'name',
        'email',
        'status',
        'assigned_to',
        'last_message_at',
        'rating',
        'review',
        'ended_at',
        'ended_by',
    ];

    protected $casts = [
        'last_message_at' => 'datetime',
    ];

    /**
     * Get the admin assigned to this conversation
     */
    /**
     * The visitor-side broadcast channel. Conversation ids are sequential, so the name is keyed
     * with the app secret: only the server (which hands it to the conversation's own browser)
     * knows it.
     */
    public static function broadcastChannelFor(int $conversationId): string
    {
        return 'chat.'.hash_hmac('sha256', 'chat-conversation:'.$conversationId, (string) config('app.key'));
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /**
     * Get all messages in this conversation
     */
    public function messages(): HasMany
    {
        return $this->hasMany(ChatMessage::class, 'conversation_id')->orderBy('created_at', 'asc');
    }

    /**
     * Get the latest message
     */
    public function latestMessage()
    {
        return $this->hasOne(ChatMessage::class, 'conversation_id')->latestOfMany();
    }

    /**
     * Get unread messages count
     */
    public function unreadCount(): int
    {
        return $this->messages()->where('is_read', false)->where('sender_type', 'user')->count();
    }
}
