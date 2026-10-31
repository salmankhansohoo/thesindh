<?php

namespace Tests\Feature;

use App\Models\ChatConversation;
use App\Models\ChatMessage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Milestone 0.7: a visitor's chat belongs to their browser (a token cookie), not to anyone who knows their email.
 */
class ChatOwnershipTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // No real-time server runs during tests.
        config(['broadcasting.default' => 'null']);
    }

    public function test_sending_a_first_message_hands_the_browser_its_token(): void
    {
        $response = $this->postJson('/api/chat/send', ['name' => 'Visitor', 'email' => 'visitor@example.com', 'message' => 'Hello'])
            ->assertOk()
            ->assertCookie('chat_token');

        $conversation = ChatConversation::firstOrFail();
        $token = $response->getCookie('chat_token', false)->getValue();

        expect($conversation->access_token_hash)->toBe(hash('sha256', $token))
            ->and($response->getCookie('chat_token', false)->isHttpOnly())->toBeTrue();
    }

    public function test_the_owner_can_read_and_continue_their_conversation(): void
    {
        $token = $this->startConversation('visitor@example.com', 'First question');

        $this->withCredentials()->withUnencryptedCookie('chat_token', $token)
            ->getJson('/api/chat/conversation?email=visitor@example.com')
            ->assertOk()
            ->assertJsonPath('data.messages.0.message', 'First question');

        $this->withCredentials()->withUnencryptedCookie('chat_token', $token)
            ->postJson('/api/chat/send', ['name' => 'Visitor', 'email' => 'visitor@example.com', 'message' => 'Follow-up'])
            ->assertOk();

        expect(ChatConversation::count())->toBe(1)
            ->and(ChatMessage::count())->toBe(2);
    }

    public function test_knowing_the_email_does_not_give_access(): void
    {
        $this->startConversation('visitor@example.com', 'Private question');
        $conversation = ChatConversation::firstOrFail();

        $this->getJson("/api/chat/conversation/{$conversation->id}?email=visitor@example.com")->assertForbidden();
        $this->postJson("/api/chat/conversation/{$conversation->id}/end", ['email' => 'visitor@example.com'])->assertForbidden();
        $this->postJson("/api/chat/conversation/{$conversation->id}/review", ['email' => 'visitor@example.com', 'rating' => 1])->assertForbidden();

        expect($conversation->fresh()->status)->toBe('open');
    }

    public function test_a_stranger_using_the_same_email_gets_a_separate_conversation(): void
    {
        $this->startConversation('visitor@example.com', 'Private question');

        $this->postJson('/api/chat/send', ['name' => 'Intruder', 'email' => 'visitor@example.com', 'message' => 'Injected'])->assertOk();

        $original = ChatConversation::orderBy('id')->firstOrFail();
        expect(ChatConversation::count())->toBe(2)
            ->and($original->messages()->pluck('message')->all())->toBe(['Private question']);
    }

    public function test_the_public_api_cannot_pretend_to_be_an_admin_typing(): void
    {
        $token = $this->startConversation('visitor@example.com', 'Hi');
        $conversation = ChatConversation::firstOrFail();

        $this->withCredentials()->withUnencryptedCookie('chat_token', $token)
            ->postJson('/api/chat/typing', ['conversation_id' => $conversation->id, 'sender_type' => 'admin', 'is_typing' => true])
            ->assertForbidden();
    }

    private function startConversation(string $email, string $message): string
    {
        $response = $this->postJson('/api/chat/send', ['name' => 'Visitor', 'email' => $email, 'message' => $message])->assertOk();

        return $response->getCookie('chat_token', false)->getValue();
    }
}
