<?php

namespace Tests\Concerns;

use App\Models\CmsRole;
use App\Models\ContentType;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Shared fixtures for CMS feature tests: seeded roles, users per role, and content entries.
 *
 * Use together with RefreshDatabase and call seedCms() in setUp().
 */
trait InteractsWithCms
{
    /**
     * Seed the built-in roles and permissions, as production does.
     */
    protected function seedCms(): void
    {
        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        // Permission gates are registered at boot, before the seeder ran.
        foreach (Permission::active()->get() as $permission) {
            Gate::define($permission->slug, fn (User $user) => $user->hasPermission($permission->slug));
        }

        // User #1 is treated as super admin, so keep test actors off that id.
        User::factory()->create();
    }

    /**
     * A fresh, approved, verified user holding one built-in role
     * (super-admin, admin, editor, author, contributor, subscriber).
     */
    protected function userWithRole(string $slug): User
    {
        $user = User::factory()->create();
        $user->assignRole(CmsRole::where('slug', $slug)->firstOrFail());

        return $user;
    }

    /**
     * One of the system content types created by migrations (history, culture, geography).
     */
    protected function contentType(string $apiId = 'history'): ContentType
    {
        $contentType = ContentType::where('api_id', $apiId)->firstOrFail();

        $this->assertTrue(Schema::hasTable($contentType->table_name), "Table {$contentType->table_name} should exist.");

        return $contentType;
    }

    /**
     * Insert an entry straight into the content table and return its id.
     * Defaults to a published entry that went live a minute ago.
     */
    protected function createEntry(string $apiId = 'history', array $attributes = []): int
    {
        $contentType = $this->contentType($apiId);
        $title = $attributes['title'] ?? 'Entry '.Str::random(6);

        $row = array_merge([
            'title' => $title,
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(4)),
            'status' => 'published',
            'published_at' => now()->subMinute(),
            'created_at' => now(),
            'updated_at' => now(),
        ], $attributes);

        return DB::table($contentType->table_name)->insertGetId($row);
    }

    protected function entry(string $apiId, int $id): ?object
    {
        return DB::table($this->contentType($apiId)->table_name)->find($id);
    }

    /**
     * Admin URL of a collection, e.g. collectionUrl('history', '/5/edit').
     */
    protected function collectionUrl(string $apiId, string $suffix = ''): string
    {
        return "/admin/content-manager/collection/api::{$apiId}{$suffix}";
    }

    /**
     * Mark a test as describing a known defect from docs/audit/ISSUES_AND_ROOT_CAUSES.md.
     *
     * The test is skipped until the milestone that fixes it removes this call.
     * Run the defects on purpose with RUN_KNOWN_DEFECTS=1 to see which still fail.
     */
    protected function knownDefect(string $issueId, string $milestone): void
    {
        if (! filter_var(env('RUN_KNOWN_DEFECTS', false), FILTER_VALIDATE_BOOL)) {
            $this->markTestSkipped("Known defect {$issueId}, fixed in Phase 0 milestone {$milestone}.");
        }
    }
}
