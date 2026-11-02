<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (decision F6): people who sign up get no role until an admin approves them and
 * chooses one.
 */
class SignUpRoleTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_password_sign_up_gets_no_role(): void
    {
        $this->post('/register', [
            'first_name' => 'Sassui',
            'last_name' => 'Punhun',
            'email' => 'sassui@example.test',
            'password' => 'a-Long-password-123',
            'password_confirmation' => 'a-Long-password-123',
        ]);

        $user = User::where('email', 'sassui@example.test')->firstOrFail();
        expect($user->roles()->count())->toBe(0)
            ->and($user->account_status)->toBe('pending');
    }

    public function test_magic_link_sign_up_gets_no_role(): void
    {
        Mail::fake();
        Cache::forever('passwordless_login', true);

        $this->post('/register/magic-link', ['name' => 'Marvi', 'email' => 'marvi@example.test']);

        expect(User::where('email', 'marvi@example.test')->firstOrFail()->roles()->count())->toBe(0);
    }

    public function test_approving_an_account_without_a_role_reminds_the_admin(): void
    {
        $pending = User::factory()->create(['account_status' => 'pending']);

        $this->actingAs($this->userWithRole('super-admin'))
            ->from('/admin/users')
            ->post("/admin/users/{$pending->id}/approve")
            ->assertSessionHas('success', 'User approved. They have no role yet: assign one so they can start working.');
    }
}
