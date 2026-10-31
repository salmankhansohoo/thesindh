<?php

namespace Tests\Feature\Content;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.2: editing content types never loses entries or leaves a type without a table.
 */
class ContentTypeSafetyTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    public function test_new_content_tables_have_every_system_column(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->post('/admin/content-types', $this->newType('festivals'))
            ->assertSessionHasNoErrors();

        expect(Schema::hasColumns('content_festivals', ContentType::SYSTEM_COLUMNS))->toBeTrue();
    }

    public function test_renaming_a_field_key_is_refused_once_entries_exist(): void
    {
        $contentType = $this->contentType('history');
        $id = $this->createEntry('history', ['excerpt' => 'Keep me']);
        $fields = $this->editorFields($contentType, fn (array $field) => $field['api_id'] === 'excerpt' ? ['api_id' => 'summary'] + $field : $field);

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}", $this->typePayload($contentType, $fields))
            ->assertSessionHasErrors('fields.1.api_id');

        expect($contentType->contentTypeFields()->pluck('api_id')->all())->toContain('excerpt')
            ->and($this->entry('history', $id)->excerpt)->toBe('Keep me');
    }

    public function test_renaming_only_the_display_name_is_allowed(): void
    {
        $contentType = $this->contentType('history');
        $this->createEntry('history', ['excerpt' => 'Keep me']);
        $fields = $this->editorFields($contentType, fn (array $field) => $field['api_id'] === 'excerpt' ? ['name' => 'Summary'] + $field : $field);

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}", $this->typePayload($contentType, $fields))
            ->assertSessionHasNoErrors();

        expect($contentType->contentTypeFields()->where('api_id', 'excerpt')->value('name'))->toBe('Summary');
    }

    public function test_field_keys_can_change_while_a_type_has_no_entries(): void
    {
        $contentType = $this->contentType('culture');
        $fields = $this->editorFields($contentType, fn (array $field) => $field['api_id'] === 'excerpt' ? ['api_id' => 'summary'] + $field : $field);

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}", $this->typePayload($contentType, $fields))
            ->assertSessionHasNoErrors();

        expect(Schema::hasColumn('content_culture', 'summary'))->toBeTrue();
    }

    public function test_removing_a_required_field_keeps_its_content_and_new_entries_still_save(): void
    {
        $contentType = $this->contentType('history');
        $id = $this->createEntry('history', ['title' => 'Still here']);
        $fields = array_values(array_filter($this->editorFields($contentType), fn (array $field) => $field['api_id'] !== 'title'));

        $this->actingAs($this->userWithRole('super-admin'))
            ->patch("/admin/content-types/{$contentType->id}/fields", ['fields' => $fields])
            ->assertSessionHasNoErrors();

        expect($this->entry('history', $id)->title)->toBe('Still here');

        DB::table('content_history')->insert(['slug' => 'no-title', 'status' => 'draft']);
        expect(DB::table('content_history')->where('slug', 'no-title')->value('title'))->toBeNull();
    }

    public function test_new_types_cannot_reuse_a_default_field_key(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))
            ->post('/admin/content-types', $this->newType('legends', [
                ['name' => 'Title again', 'api_id' => 'title', 'type' => 'text'],
            ]))
            ->assertSessionHasErrors('fields.0.api_id');

        expect(ContentType::where('api_id', 'legends')->exists())->toBeFalse();
    }

    public function test_a_type_whose_table_cannot_be_created_is_removed_again(): void
    {
        $contentType = ContentType::create($this->newType('broken') + ['table_name' => 'content_broken', 'fields' => []]);
        ContentTypeField::create(['content_type_id' => $contentType->id, 'name' => 'Subtitle', 'api_id' => 'subtitle', 'type' => 'text', 'order' => 0]);

        // SQLite index names are database-wide, so this name clash makes CREATE TABLE fail.
        Schema::create('index_clash', function ($table) {
            $table->string('status')->index('content_broken_status_index');
        });

        expect(fn () => $contentType->createTableOrDiscard())->toThrow(QueryException::class);

        expect(ContentType::withTrashed()->where('api_id', 'broken')->exists())->toBeFalse()
            ->and(ContentTypeField::where('content_type_id', $contentType->id)->exists())->toBeFalse()
            ->and(Schema::hasTable('content_broken'))->toBeFalse();
    }

    public function test_other_content_types_can_still_be_deleted(): void
    {
        $admin = $this->userWithRole('super-admin');
        $this->actingAs($admin)->post('/admin/content-types', $this->newType('recipes'));

        $this->actingAs($admin)->delete('/admin/content-types/recipes')
            ->assertRedirect('/admin/content-types');

        expect(ContentType::withTrashed()->where('api_id', 'recipes')->exists())->toBeFalse()
            ->and(Schema::hasTable('content_recipes'))->toBeFalse();
    }

    public function test_bulk_delete_skips_built_in_types(): void
    {
        $admin = $this->userWithRole('super-admin');
        $this->actingAs($admin)->post('/admin/content-types', $this->newType('recipes'));

        $this->actingAs($admin)->post('/admin/content-types/bulk-action', [
            'action' => 'delete',
            'ids' => ContentType::whereIn('api_id', ['history', 'recipes'])->pluck('id')->all(),
        ])->assertSessionHas('error');

        expect(ContentType::where('api_id', 'history')->exists())->toBeTrue()
            ->and(Schema::hasTable('content_history'))->toBeTrue()
            ->and(ContentType::where('api_id', 'recipes')->exists())->toBeFalse();
    }

    public function test_soft_deleting_a_type_keeps_its_table(): void
    {
        $this->actingAs($this->userWithRole('super-admin'))->post('/admin/content-types', $this->newType('recipes'));

        ContentType::where('api_id', 'recipes')->firstOrFail()->delete();

        expect(Schema::hasTable('content_recipes'))->toBeTrue();
    }

    public function test_bulk_duplicate_copies_fields_and_creates_the_table(): void
    {
        $history = $this->contentType('history');

        $this->actingAs($this->userWithRole('super-admin'))
            ->post('/admin/content-types/bulk-action', ['action' => 'duplicate', 'ids' => [$history->id]])
            ->assertSessionHas('success');

        $copy = ContentType::where('api_id', 'history_copy')->firstOrFail();

        expect($copy->contentTypeFields()->pluck('api_id')->sort()->values()->all())
            ->toBe($history->contentTypeFields()->pluck('api_id')->sort()->values()->all())
            ->and(Schema::hasTable('content_history_copy'))->toBeTrue()
            ->and((bool) $copy->is_system)->toBeFalse();
    }

    /**
     * The fields as the content-type editor sends them back: from the fields JSON, with ids.
     *
     * @return list<array<string, mixed>>
     */
    private function editorFields(ContentType $contentType, ?callable $change = null): array
    {
        $fields = array_map(fn (array $field) => [
            'id' => $field['id'],
            'name' => $field['name'],
            'api_id' => $field['api_id'],
            'type' => $field['type'],
            'is_required' => (bool) $field['is_required'],
            'is_unique' => (bool) $field['is_unique'],
            'is_translatable' => (bool) $field['is_translatable'],
            'options' => $field['options'] ?? [],
            'order' => (int) $field['order'],
        ], $contentType->fresh()->fields);

        return $change ? array_map($change, $fields) : $fields;
    }

    /**
     * The editor posts the whole type (`...selectedType`) along with its fields.
     */
    private function typePayload(ContentType $contentType, array $fields): array
    {
        return [
            'name' => $contentType->name,
            'api_id' => $contentType->api_id,
            'singular_name' => $contentType->singular_name,
            'plural_name' => $contentType->plural_name,
            'kind' => $contentType->kind,
            'description' => $contentType->description,
            'icon' => $contentType->icon,
            'is_translatable' => (bool) $contentType->is_translatable,
            'supports_categories' => (bool) $contentType->supports_categories,
            'supports_tags' => (bool) $contentType->supports_tags,
            'fields' => $fields,
        ];
    }

    private function newType(string $apiId, array $fields = []): array
    {
        return [
            'name' => ucfirst($apiId),
            'api_id' => $apiId,
            'singular_name' => ucfirst($apiId),
            'plural_name' => ucfirst($apiId),
            'kind' => 'collection',
            'fields' => $fields,
        ];
    }
}
