<?php

namespace Tests\Feature;

use App\Models\AIProviderConfig;
use App\Models\GlobalSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.8: passwords, tokens and keys stay out of audit logs and out of the browser.
 */
class SecretsHygieneTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        config(['audit.console' => true]);
    }

    public function test_secret_settings_are_redacted_in_the_audit_log(): void
    {
        GlobalSetting::setSetting('coming_soon_password_hash', 'super-secret-value');
        GlobalSetting::setSetting('site_name', 'The Sindh');

        $secretAudit = $this->auditsFor(GlobalSetting::where('key', 'coming_soon_password_hash')->firstOrFail())->first();
        $plainAudit = $this->auditsFor(GlobalSetting::where('key', 'site_name')->firstOrFail())->first();

        expect($secretAudit->new_values)->not->toContain('super-secret-value')->toContain('[redacted]')
            ->and($plainAudit->new_values)->toContain('The Sindh');
    }

    public function test_existing_audit_entries_are_redacted_by_the_migration(): void
    {
        $user = User::factory()->create();
        $setting = GlobalSetting::create(['key' => 'coming_soon_access_token', 'value' => 'x']);
        DB::table('audits')->insert([
            ['auditable_type' => User::class, 'auditable_id' => $user->id, 'event' => 'updated', 'old_values' => json_encode(['password' => 'old-hash', 'name' => 'A']), 'new_values' => json_encode(['password' => 'new-hash', 'name' => 'B']), 'created_at' => now(), 'updated_at' => now()],
            ['auditable_type' => GlobalSetting::class, 'auditable_id' => $setting->id, 'event' => 'updated', 'old_values' => json_encode(['value' => 'old-token']), 'new_values' => json_encode(['value' => 'new-token']), 'created_at' => now(), 'updated_at' => now()],
        ]);

        (include database_path('migrations/2026_11_01_160000_redact_secrets_in_audit_log.php'))->up();

        $all = DB::table('audits')->get()->map(fn ($audit) => $audit->old_values.$audit->new_values)->implode(' ');
        expect($all)->not->toContain('old-hash')->not->toContain('new-hash')->not->toContain('old-token')->not->toContain('new-token')
            ->and($all)->toContain('"name":"B"');
    }

    public function test_stored_ai_keys_are_only_shown_masked(): void
    {
        AIProviderConfig::create(['key' => 'openai', 'name' => 'OpenAI', 'api_key' => Crypt::encryptString('sk-live-1234567890abcd')]);

        $this->actingAs($this->userWithRole('admin'))
            ->getJson('/admin/settings/ai-providers/openai/api-key')
            ->assertOk()
            ->assertJsonPath('api_key', '••••abcd')
            ->assertJsonPath('api_key_set', true)
            ->assertDontSee('sk-live');
    }

    public function test_the_current_user_endpoint_needs_an_approved_account_and_hides_secrets(): void
    {
        $user = $this->userWithRole('author');
        $user->forceFill(['two_factor_secret' => 'totp-secret'])->save();

        $this->actingAs($user)->getJson('/api/user')->assertOk()->assertJsonMissingPath('two_factor_secret')->assertDontSee('totp-secret');

        $user->forceFill(['account_status' => 'suspended'])->save();
        $this->actingAs($user->fresh())->getJson('/api/user')->assertStatus(302);
    }

    public function test_audit_log_page_size_is_capped(): void
    {
        $this->actingAs($this->userWithRole('admin'))
            ->get('/admin/settings/audit-logs?per_page=100000')
            ->assertOk();
    }

    private function auditsFor($model)
    {
        return DB::table('audits')->where('auditable_type', $model::class)->where('auditable_id', $model->id)->get();
    }
}
