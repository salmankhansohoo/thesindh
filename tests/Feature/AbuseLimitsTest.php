<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.9: API limits, security headers, and what route names visitors receive.
 */
class AbuseLimitsTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    public function test_the_public_api_is_rate_limited(): void
    {
        $this->getJson('/api/content/types')
            ->assertOk()
            ->assertHeader('X-RateLimit-Limit', '300');
    }

    public function test_only_super_admins_can_sync_the_icon_library(): void
    {
        $this->actingAs($this->userWithRole('admin'))->postJson('/api/icons/sync')->assertForbidden();
        $this->actingAs($this->userWithRole('admin'))->postJson('/api/icons/check-and-sync')->assertForbidden();
    }

    public function test_api_responses_carry_security_headers_too(): void
    {
        $this->getJson('/api/content/types')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN');
    }

    public function test_signed_in_users_still_receive_admin_route_names(): void
    {
        $this->actingAs($this->userWithRole('editor'))
            ->get('/history')
            ->assertOk()
            ->assertSee('admin.dashboard', false);
    }

    public function test_guests_still_receive_public_route_names(): void
    {
        $this->get('/history')
            ->assertOk()
            ->assertSee('public.history', false)
            ->assertSee('login', false);
    }
}
