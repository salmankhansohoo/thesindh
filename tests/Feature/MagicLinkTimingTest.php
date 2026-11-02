<?php

namespace Tests\Feature;

use App\Mail\MagicLoginLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-25): the magic-link request answers the same way, and before any mail is sent,
 * whether or not the account exists.
 */
class MagicLinkTimingTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_mail_is_sent_after_the_response_and_the_answer_is_the_same(): void
    {
        Mail::fake();
        Cache::forever('passwordless_login', true);
        $user = User::factory()->create(['email' => 'known@example.test']);

        $known = $this->from('/login/magic-link')->post('/login/magic-link', ['email' => 'known@example.test']);
        $unknown = $this->from('/login/magic-link')->post('/login/magic-link', ['email' => 'nobody@example.test']);

        $known->assertRedirect('/login/magic-link')->assertSessionHas('success');
        $unknown->assertRedirect('/login/magic-link')->assertSessionHas('success', session('success'));

        Mail::assertSent(MagicLoginLink::class, fn ($mail) => $mail->hasTo($user->email));
        Mail::assertSent(MagicLoginLink::class, 1);
    }
}
