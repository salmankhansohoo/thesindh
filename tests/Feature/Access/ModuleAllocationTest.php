<?php

namespace Tests\Feature\Access;

use App\Models\CmsRole;
use App\Models\ModuleAllocation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.3 (roles plan §5): a role or user limited to some content types can't see or touch
 * the others, in the sidebar, the lists or by URL.
 */
class ModuleAllocationTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    private function allocate(string $subjectType, int $subjectId, ?string $apiId, string $effect = 'allow', $expiresAt = null): void
    {
        ModuleAllocation::create([
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'module' => 'content',
            'content_type_id' => $apiId ? $this->contentType($apiId)->id : null,
            'effect' => $effect,
            'expires_at' => $expiresAt,
        ]);
    }

    public function test_a_section_editor_works_only_in_their_section(): void
    {
        $sectionEditor = CmsRole::where('slug', 'section-editor')->firstOrFail();
        $this->allocate('role', $sectionEditor->id, 'history');
        $editor = $this->userWithRole('section-editor');
        $history = $this->contentType('history');
        $culture = $this->contentType('culture');

        expect(Gate::forUser($editor)->allows('entry.publish', [$history]))->toBeTrue()
            ->and(Gate::forUser($editor)->allows('entry.publish', [$culture]))->toBeFalse()
            ->and(Gate::forUser($editor)->allows('entry.manageTaxonomy', [$culture, 'create', 'categories']))->toBeFalse();

        $this->actingAs($editor)->get($this->collectionUrl('history'))->assertOk();
        $this->actingAs($editor)->get($this->collectionUrl('culture'))->assertForbidden();
        $this->actingAs($editor)->get($this->collectionUrl('culture', '/create'))->assertForbidden();

        $sidebar = collect($this->actingAs($editor)->getJson('/admin/content-types/navigation')->json('data'))->pluck('api_id')->all();
        expect($sidebar)->toBe(['history']);
    }

    public function test_roles_without_allocations_are_not_limited(): void
    {
        $editor = $this->userWithRole('managing-editor');

        $this->actingAs($editor)->get($this->collectionUrl('culture'))->assertOk();
        expect(collect($this->actingAs($editor)->getJson('/admin/content-types/navigation')->json('data'))->count())->toBeGreaterThan(1);
    }

    public function test_user_exceptions_add_or_remove_types_and_can_expire(): void
    {
        $sectionEditor = CmsRole::where('slug', 'section-editor')->firstOrFail();
        $this->allocate('role', $sectionEditor->id, 'history');
        $guest = $this->userWithRole('section-editor');

        // A guest researcher also gets Geography, but only until yesterday.
        $this->allocate('user', $guest->id, 'geography', 'allow', now()->subDay());
        $this->actingAs($guest)->get($this->collectionUrl('geography'))->assertForbidden();

        ModuleAllocation::where('subject_type', 'user')->update(['expires_at' => now()->addWeek()]);
        app(\App\Services\Access\AccessService::class)->flush();
        $this->actingAs($guest)->get($this->collectionUrl('geography'))->assertOk();

        // A managing editor with History denied for them alone.
        $managing = $this->userWithRole('managing-editor');
        $this->allocate('user', $managing->id, 'history', 'deny');
        $this->actingAs($managing)->get($this->collectionUrl('history'))->assertForbidden();
        $this->actingAs($managing)->get($this->collectionUrl('culture'))->assertOk();
    }
}
