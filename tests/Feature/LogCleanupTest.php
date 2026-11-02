<?php

namespace Tests\Feature;

use App\Models\LoginHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.4 (owner decision A2): logs are kept until a Super Admin deletes them, by age or one
 * entry at a time.
 */
class LogCleanupTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    private function audit(int $daysAgo): int
    {
        return DB::table('audits')->insertGetId([
            // A made-up record, so the audit package's own pruning (per audited record) leaves these alone.
            'event' => 'updated', 'auditable_type' => 'Tests\\LogCleanupRecord', 'auditable_id' => 999,
            'created_at' => now()->subDays($daysAgo), 'updated_at' => now()->subDays($daysAgo),
        ]);
    }

    public function test_super_admins_delete_entries_older_than_a_number_of_days(): void
    {
        DB::table('audits')->delete();
        $old = $this->audit(400);
        $recent = $this->audit(10);

        $this->actingAs($this->userWithRole('super-admin'))->from('/admin/settings/audit-logs')
            ->delete('/admin/settings/logs/audit', ['days' => 365])
            ->assertSessionHas('success', 'Deleted 1 entry older than 365 days.');

        expect(DB::table('audits')->where('id', $old)->exists())->toBeFalse()
            ->and(DB::table('audits')->where('id', $recent)->exists())->toBeTrue();
    }

    public function test_super_admins_delete_a_single_entry(): void
    {
        $entry = LoginHistory::query()->create(['user_type' => 'App\\Models\\User', 'user_id' => 1, 'login_at' => now(), 'login_successful' => true]);

        $this->actingAs($this->userWithRole('super-admin'))->from('/admin/settings/login-history')
            ->delete("/admin/settings/logs/login/{$entry->id}")
            ->assertSessionHas('success');

        expect(LoginHistory::query()->whereKey($entry->id)->exists())->toBeFalse();
    }

    public function test_nobody_else_can_delete_logs(): void
    {
        $id = $this->audit(400);

        foreach (['admin', 'editor'] as $role) {
            $this->actingAs($this->userWithRole($role))->delete('/admin/settings/logs/audit', ['days' => 1])->assertForbidden();
            $this->actingAs($this->userWithRole($role))->delete("/admin/settings/logs/audit/{$id}")->assertForbidden();
            $this->actingAs($this->userWithRole($role))->deleteJson('/admin/ai-translations/activities')->assertForbidden();
        }

        expect(DB::table('audits')->where('id', $id)->exists())->toBeTrue();
        $this->actingAs($this->userWithRole('super-admin'))->delete('/admin/settings/logs/unknown', ['days' => 1])->assertNotFound();
    }
}
