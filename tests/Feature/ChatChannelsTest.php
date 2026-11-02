<?php

namespace Tests\Feature;

use App\Events\MessageSent;
use App\Events\UserTyping;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-12): visitor chat channels can't be guessed from conversation ids, and the
 * admin chat channel is private to the staff who can open the Chat screen.
 */
class ChatChannelsTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_visitor_channels_do_not_reveal_the_conversation_id(): void
    {
        $first = ChatConversation::broadcastChannelFor(1);
        $second = ChatConversation::broadcastChannelFor(2);

        expect($first)->toStartWith('chat.')
            ->and($first)->not->toBe('chat.1')
            ->and(strlen($first))->toBe(strlen('chat.') + 64)
            ->and($first)->not->toBe($second)
            ->and(ChatConversation::broadcastChannelFor(1))->toBe($first);

        $channels = collect((new UserTyping(7, 'user'))->broadcastOn())->map(fn ($c) => $c->name)->all();
        expect($channels)->toContain(ChatConversation::broadcastChannelFor(7))
            ->and($channels)->toContain('private-admin.chat')
            ->and($channels)->not->toContain('chat.7');

        $message = new ChatMessage(['conversation_id' => 7]);
        $channels = collect((new MessageSent($message))->broadcastOn())->map(fn ($c) => $c->name)->all();
        expect($channels)->toContain(ChatConversation::broadcastChannelFor(7))
            ->and($channels)->not->toContain('chat.7');
    }

    public function test_only_chat_staff_may_listen_on_the_admin_channel(): void
    {
        $this->seedCms();
        $allows = Broadcast::getChannels()->get('admin.chat');

        expect($allows($this->userWithRole('super-admin')))->toBeTrue()
            ->and($allows($this->userWithRole('admin')))->toBeTrue()
            ->and($allows($this->userWithRole('author')))->toBeFalse()
            ->and($allows($this->userWithRole('contributor')))->toBeFalse();
    }
}
