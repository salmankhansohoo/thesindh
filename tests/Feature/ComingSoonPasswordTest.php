<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-24): the coming-soon password is stored as a one-way hash and never sent back
 * to the browser.
 */
class ComingSoonPasswordTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_the_password_is_hashed_and_still_lets_visitors_in(): void
    {
        $this->seedCms();

        $this->actingAs($this->userWithRole('super-admin'))
            ->postJson('/admin/settings/general/coming-soon-password', ['password_enabled' => true, 'password' => 'sindh-preview'])
            ->assertOk();

        $stored = GlobalSetting::getSetting('coming_soon_password_hash');
        expect(Hash::isHashed((string) $stored))->toBeTrue()
            ->and(Hash::check('sindh-preview', $stored))->toBeTrue();

        $this->postJson('/coming-soon/verify', ['password' => 'wrong'])->assertStatus(422);
        $this->postJson('/coming-soon/verify', ['password' => 'sindh-preview'])->assertOk()->assertCookie('coming_soon_access');
    }

    public function test_the_settings_page_never_receives_the_password(): void
    {
        $this->withoutVite();
        $this->seedCms();
        GlobalSetting::setSetting('coming_soon_password_hash', Hash::make('sindh-preview'));

        $this->actingAs($this->userWithRole('super-admin'))
            ->get('/admin/settings/general')
            ->assertOk()
            ->assertDontSee('sindh-preview')
            ->assertInertia(fn ($page) => $page->where('comingSoonPasswordSet', true)->missing('comingSoonPasswordCurrent'));
    }

    public function test_the_migration_turns_an_encrypted_password_into_a_hash(): void
    {
        GlobalSetting::setSetting('coming_soon_password_hash', Crypt::encryptString('old-password'));

        (require database_path('migrations/2026_11_02_100000_hash_coming_soon_password.php'))->up();

        $stored = DB::table('global_settings')->where('key', 'coming_soon_password_hash')->value('value');
        expect(Hash::check('old-password', $stored))->toBeTrue();
    }
}
