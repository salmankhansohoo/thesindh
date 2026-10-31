<?php

namespace Tests\Feature;

use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\CmsRole;
use App\Models\ContentType;
use App\Models\Icon;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * The desired behaviour for every Phase 0 issue in docs/audit/ISSUES_AND_ROOT_CAUSES.md.
 *
 * Each test is skipped (knownDefect) until its milestone fixes the issue and removes the call.
 * RUN_KNOWN_DEFECTS=1 php artisan test --filter=KnownDefectsTest shows which still fail.
 */
class KnownDefectsTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    // Milestone 0.2: content-type data safety

    public function test_d01_saving_fields_keeps_featured_flags_and_view_counts(): void
    {

        $contentType = $this->contentType('history');
        $id = $this->createEntry('history', ['is_featured' => true, 'view_count' => 42]);

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}/fields", ['fields' => $this->fieldPayload($contentType)]);

        expect(Schema::hasColumns('content_history', ['is_featured', 'view_count', 'comments_override']))->toBeTrue()
            ->and((bool) $this->entry('history', $id)->is_featured)->toBeTrue()
            ->and((int) $this->entry('history', $id)->view_count)->toBe(42);
    }

    public function test_d02_renaming_a_field_never_loses_its_data(): void
    {

        $contentType = $this->contentType('history');
        $id = $this->createEntry('history', ['excerpt' => 'Keep me']);
        $fields = array_map(
            fn (array $field) => $field['api_id'] === 'excerpt' ? ['api_id' => 'summary'] + $field : $field,
            $this->fieldPayload($contentType),
        );

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}/fields", ['fields' => $fields]);

        // Either the rename is refused (excerpt kept) or it is a real rename (value moves to summary).
        $row = (array) $this->entry('history', $id);
        expect($row['excerpt'] ?? $row['summary'] ?? null)->toBe('Keep me');
    }

    public function test_d03_system_content_types_cannot_be_deleted(): void
    {

        $this->createEntry('history');

        $this->actingAs($this->userWithRole('super-admin'))->delete('/admin/content-types/history');

        expect(ContentType::where('api_id', 'history')->exists())->toBeTrue()
            ->and(Schema::hasTable('content_history'))->toBeTrue()
            ->and(DB::table('content_history')->count())->toBe(1);
    }

    public function test_d05_system_column_names_are_rejected_as_field_names(): void
    {

        $contentType = $this->contentType('history');
        $fields = [...$this->fieldPayload($contentType), [
            'name' => 'Status', 'api_id' => 'status', 'type' => 'text',
            'is_required' => false, 'is_unique' => false, 'is_translatable' => false, 'order' => 99,
        ]];

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}/fields", ['fields' => $fields]);

        expect($contentType->contentTypeFields()->where('api_id', 'status')->exists())->toBeFalse();
    }

    public function test_d06_system_content_tables_have_every_system_column(): void
    {

        foreach (['content_history', 'content_culture', 'content_geography'] as $table) {
            expect(Schema::hasColumns($table, ['is_featured', 'view_count', 'comments_override']))
                ->toBeTrue("{$table} is missing system columns");
        }
    }

    // Milestone 0.3: public visibility

    public function test_s04_the_public_api_hides_trashed_entries(): void
    {

        $id = $this->createEntry('history', ['deleted_at' => now()]);

        $this->getJson("/api/content/history/{$id}")->assertNotFound();
    }

    public function test_s04_the_public_api_hides_future_dated_entries(): void
    {

        $id = $this->createEntry('history', ['published_at' => now()->addDay()]);

        $this->getJson("/api/content/history/{$id}")->assertNotFound();
    }

    // Milestone 0.4: media

    public function test_b01_article_bodies_with_images_survive_public_rendering(): void
    {
        $this->knownDefect('B-01', '0.4');

        $body = 'Intro paragraph. ![Ruins](http://localhost/media/uploads/ruins.jpg) Closing paragraph.';
        $this->createEntry('history', ['slug' => 'with-image', 'description' => $body]);

        $this->get('/history/with-image')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('entry.data.description', fn (string $description) => str_contains($description, 'Intro paragraph.')
                    && str_contains($description, 'Closing paragraph.')));
    }

    public function test_s08_html_disguised_as_an_image_is_rejected(): void
    {
        $this->knownDefect('S-08', '0.4');

        Storage::fake('public');
        $file = UploadedFile::fake()->createWithContent('photo.jpg', '<html><body><script>alert(1)</script></body></html>');

        $response = $this->actingAs($this->userWithRole('author'))
            ->post('/admin/media', ['media' => [$file]], ['Accept' => 'application/json']);

        $response->assertStatus(422);
        expect(DB::table('media')->count())->toBe(0);
    }

    // Milestone 0.5: content authorization (and the role seeder that defines it, N-01)

    public function test_s01_contributors_cannot_publish_when_creating(): void
    {
        $this->knownDefect('S-01', '0.5');

        $this->actingAs($this->userWithRole('contributor'))
            ->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'Unreviewed']);

        expect(DB::table('content_history')->where('status', 'published')->count())->toBe(0);
    }

    public function test_s01_contributors_cannot_publish_with_toggle_or_bulk_actions(): void
    {
        $this->knownDefect('S-01', '0.5');

        $contributor = $this->userWithRole('contributor');
        $id = $this->createEntry('history', ['status' => 'draft', 'published_at' => null, 'created_by' => $contributor->id]);

        $this->actingAs($contributor)->patch($this->collectionUrl('history', "/{$id}/toggle-published"));
        $this->actingAs($contributor)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'publish', 'entries' => [$id]]);

        expect($this->entry('history', $id)->status)->toBe('draft');
    }

    public function test_s01_authors_cannot_edit_other_peoples_entries(): void
    {
        $this->knownDefect('S-01', '0.5');

        $owner = $this->userWithRole('author');
        $id = $this->createEntry('history', ['title' => 'Original', 'created_by' => $owner->id]);

        $this->actingAs($this->userWithRole('author'))
            ->put($this->collectionUrl('history', "/{$id}"), ['status' => 'published', 'title' => 'Vandalised'])
            ->assertForbidden();

        expect($this->entry('history', $id)->title)->toBe('Original');
    }

    public function test_s01_authors_cannot_delete_other_peoples_entries(): void
    {
        $this->knownDefect('S-01', '0.5');

        $id = $this->createEntry('history', ['created_by' => $this->userWithRole('author')->id]);
        $other = $this->userWithRole('author');

        $this->actingAs($other)->delete($this->collectionUrl('history', "/{$id}"))->assertForbidden();
        $this->actingAs($other)->post($this->collectionUrl('history', '/bulk-action'), ['action' => 'delete_permanently', 'entries' => [$id]]);

        expect($this->entry('history', $id))->not->toBeNull()
            ->and($this->entry('history', $id)->deleted_at)->toBeNull();
    }

    public function test_n01_resetting_roles_to_defaults_keeps_contributors_from_publishing(): void
    {
        $this->knownDefect('N-01', '0.5');

        // Admin › Database updates › "Roles & permissions" runs this same seeder.
        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        $this->actingAs($this->userWithRole('contributor'))
            ->post($this->collectionUrl('history'), ['status' => 'published', 'title' => 'After reset']);

        expect(DB::table('content_history')->where('status', 'published')->count())->toBe(0);
    }

    // Milestone 0.6: user and role safety

    public function test_s02_admins_cannot_change_a_super_admins_credentials(): void
    {
        $this->knownDefect('S-02', '0.6');

        $superAdmin = $this->userWithRole('super-admin');
        $originalHash = $superAdmin->password;

        $this->actingAs($this->userWithRole('admin'))->put("/admin/users/{$superAdmin->id}", [
            'first_name' => 'Taken',
            'last_name' => 'Over',
            'email' => 'attacker@example.com',
            'password' => 'Takeover-Passw0rd!',
            'password_confirmation' => 'Takeover-Passw0rd!',
        ])->assertForbidden();

        $superAdmin->refresh();
        expect($superAdmin->email)->not->toBe('attacker@example.com')
            ->and($superAdmin->password)->toBe($originalHash);
    }

    public function test_s05_admins_can_create_a_user_with_a_lower_role(): void
    {
        $this->knownDefect('S-05', '0.6');

        $authorRole = CmsRole::where('slug', 'author')->firstOrFail();

        $this->actingAs($this->userWithRole('admin'))->post('/admin/users', [
            'first_name' => 'New',
            'last_name' => 'Author',
            'email' => 'new.author@example.com',
            'password' => 'Str0ng-Passw0rd!x',
            'password_confirmation' => 'Str0ng-Passw0rd!x',
            'roles' => [$authorRole->id],
        ])->assertRedirect('/admin/users');

        expect(User::where('email', 'new.author@example.com')->firstOrFail()->hasRole('author'))->toBeTrue();
    }

    public function test_s05_admins_cannot_create_a_super_admin(): void
    {
        $this->knownDefect('S-05', '0.6');

        $superAdminRole = CmsRole::where('slug', 'super-admin')->firstOrFail();

        $this->actingAs($this->userWithRole('admin'))->post('/admin/users', [
            'first_name' => 'Shadow',
            'last_name' => 'Admin',
            'email' => 'shadow@example.com',
            'password' => 'Str0ng-Passw0rd!x',
            'password_confirmation' => 'Str0ng-Passw0rd!x',
            'roles' => [$superAdminRole->id],
        ])->assertForbidden();

        expect(User::where('email', 'shadow@example.com')->exists())->toBeFalse();
    }

    public function test_s06_a_global_role_cannot_be_assigned_twice(): void
    {
        $this->knownDefect('S-06', '0.6');

        $user = User::factory()->create();
        $role = CmsRole::where('slug', 'author')->firstOrFail();
        $row = ['user_id' => $user->id, 'role_id' => $role->id, 'team_id' => null, 'created_at' => now(), 'updated_at' => now()];

        DB::table('user_roles')->insert($row);

        // The unique key must hold for global roles (team_id NULL) too.
        expect(fn () => DB::table('user_roles')->insert($row))->toThrow(QueryException::class);
    }

    public function test_s07_user_number_one_has_no_power_without_the_super_admin_role(): void
    {
        $this->knownDefect('S-07', '0.6');

        $first = User::findOrFail(1);

        expect($first->hasRole('super-admin'))->toBeFalse()
            ->and($first->hasPermission('manage-users'))->toBeFalse();
    }

    // Milestone 0.7: chat

    public function test_s03_a_chat_cannot_be_read_by_knowing_the_visitors_email(): void
    {
        $this->knownDefect('S-03', '0.7');

        $conversation = ChatConversation::create(['name' => 'Visitor', 'email' => 'visitor@example.com', 'status' => 'open']);
        ChatMessage::create(['conversation_id' => $conversation->id, 'message' => 'my private question', 'sender_type' => 'user']);

        $this->getJson('/api/chat/conversation?email=visitor@example.com')
            ->assertDontSee('my private question');
    }

    // Milestone 0.8: secrets

    public function test_s09_password_changes_are_not_written_to_the_audit_log(): void
    {
        $this->knownDefect('S-09', '0.8');

        config(['audit.console' => true]);
        $user = User::factory()->create();

        $user->update(['name' => 'Renamed', 'password' => Hash::make('Another-Passw0rd!')]);

        $audits = DB::table('audits')->where('auditable_type', User::class)->where('auditable_id', $user->id)->get();
        expect($audits->where('event', 'updated'))->not->toBeEmpty();

        foreach ($audits as $audit) {
            expect((string) $audit->old_values.(string) $audit->new_values)->not->toContain('password');
        }
    }

    public function test_s10_two_factor_secrets_are_never_serialized(): void
    {
        $this->knownDefect('S-10', '0.8');

        $user = User::factory()->create();
        $user->forceFill(['two_factor_secret' => 'secret', 'two_factor_recovery_codes' => 'codes'])->save();

        expect($user->fresh()->toArray())
            ->not->toHaveKey('two_factor_secret')
            ->not->toHaveKey('two_factor_recovery_codes');
    }

    // Milestone 0.9: abuse limits and headers

    public function test_s11_the_icons_api_caps_the_page_size(): void
    {
        $this->knownDefect('S-11', '0.9');

        Icon::create(['name' => 'house', 'display_name' => 'House', 'category' => 'general', 'is_active' => true]);

        $this->getJson('/api/icons?limit=5000')
            ->assertOk()
            ->assertJsonPath('meta.limit', fn ($limit) => (int) $limit <= 100);
    }

    public function test_m03_pages_send_security_headers(): void
    {
        $this->knownDefect('M-03', '0.9');

        $this->get('/history')
            ->assertOk()
            ->assertHeader('X-Frame-Options')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy');
    }

    public function test_m04_guests_do_not_receive_admin_route_names(): void
    {
        $this->knownDefect('M-04', '0.9');

        $this->get('/history')
            ->assertOk()
            ->assertDontSee('admin.users.index', false);
    }

    /**
     * The type's current fields in the shape the field editor submits.
     *
     * @return list<array<string, mixed>>
     */
    private function fieldPayload(ContentType $contentType): array
    {
        return $contentType->contentTypeFields()->orderBy('order')->get()->map(fn ($field) => [
            'name' => $field->name,
            'api_id' => $field->api_id,
            'type' => $field->type,
            'is_required' => (bool) $field->is_required,
            'is_unique' => (bool) $field->is_unique,
            'is_translatable' => (bool) $field->is_translatable,
            'options' => $field->options ?? [],
            'order' => (int) $field->order,
        ])->all();
    }
}
