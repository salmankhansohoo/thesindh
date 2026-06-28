<?php

namespace Database\Seeders;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class SindhFoundationContentTypesSeeder extends Seeder
{
    /**
     * Ensure core Sindh encyclopedia collection types exist (History, Culture, Geography).
     */
    public function run(): void
    {
        if (! Schema::hasTable('content_types')) {
            return;
        }

        $definitions = [
            [
                'name' => 'History',
                'api_id' => 'history',
                'singular_name' => 'History Entry',
                'plural_name' => 'History',
                'description' => 'Historical articles, timelines, and heritage stories from Sindh.',
                'icon' => 'scroll-text',
                'order' => 10,
                'frontend_slug' => 'history',
            ],
            [
                'name' => 'Culture',
                'api_id' => 'culture',
                'singular_name' => 'Culture Entry',
                'plural_name' => 'Culture',
                'description' => 'Sindhi culture, traditions, arts, and festivals.',
                'icon' => 'palette',
                'order' => 20,
                'frontend_slug' => 'culture',
            ],
            [
                'name' => 'Geography',
                'api_id' => 'geography',
                'singular_name' => 'Geography Entry',
                'plural_name' => 'Geography',
                'description' => 'Places, landscapes, and geographical features of Sindh.',
                'icon' => 'map',
                'order' => 30,
                'frontend_slug' => 'geography',
            ],
        ];

        foreach ($definitions as $definition) {
            $this->ensureContentType($definition);
        }
    }

    /**
     * @param  array{name: string, api_id: string, singular_name: string, plural_name: string, description: string, icon: string, order: int, frontend_slug: string}  $definition
     */
    private function ensureContentType(array $definition): void
    {
        $contentType = ContentType::withTrashed()->where('api_id', $definition['api_id'])->first();

        if ($contentType?->trashed()) {
            $contentType->restore();
        }

        if (! $contentType) {
            $contentType = ContentType::create([
                'name' => $definition['name'],
                'api_id' => $definition['api_id'],
                'singular_name' => $definition['singular_name'],
                'plural_name' => $definition['plural_name'],
                'kind' => 'collection',
                'table_name' => 'content_'.$definition['api_id'],
                'description' => $definition['description'],
                'icon' => $definition['icon'],
                'order' => $definition['order'],
                'frontend_slug' => $definition['frontend_slug'],
                'url_pattern' => '/'.$definition['frontend_slug'].'/{slug}',
                'is_translatable' => true,
                'is_published' => true,
                'is_api_enabled' => true,
                'is_frontend_enabled' => true,
                'pagebuilder_enabled' => false,
                'supports_categories' => true,
                'supports_tags' => true,
                'is_system' => true,
                'fields' => [],
            ]);
        } else {
            $contentType->update([
                'name' => $definition['name'],
                'singular_name' => $definition['singular_name'],
                'plural_name' => $definition['plural_name'],
                'description' => $definition['description'],
                'icon' => $definition['icon'],
                'order' => $definition['order'],
                'frontend_slug' => $definition['frontend_slug'],
                'url_pattern' => '/'.$definition['frontend_slug'].'/{slug}',
                'table_name' => 'content_'.$definition['api_id'],
                'is_published' => true,
                'is_frontend_enabled' => true,
                'is_api_enabled' => true,
                'deleted_at' => null,
                'is_system' => true,
            ]);
        }

        $this->ensureDefaultFields($contentType);
        $this->syncFieldsJson($contentType);
        $contentType->createDynamicTable();
    }

    private function ensureDefaultFields(ContentType $contentType): void
    {
        if (! Schema::hasTable('content_type_fields')) {
            return;
        }

        $defaultFields = [
            [
                'name' => 'Title',
                'api_id' => 'title',
                'type' => 'text',
                'options' => [],
                'validations' => ['required', 'string', 'max:255'],
                'order' => 0,
                'is_required' => true,
                'is_unique' => false,
                'is_translatable' => true,
                'is_default' => true,
            ],
            [
                'name' => 'Excerpt',
                'api_id' => 'excerpt',
                'type' => 'textarea',
                'options' => [],
                'validations' => ['nullable', 'string', 'max:1000'],
                'order' => 1,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => true,
                'is_default' => true,
            ],
            [
                'name' => 'Description',
                'api_id' => 'description',
                'type' => 'richtext',
                'options' => [],
                'validations' => ['nullable', 'string'],
                'order' => 2,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => true,
                'is_default' => true,
            ],
            [
                'name' => 'Featured Image',
                'api_id' => 'featured_image',
                'type' => 'image',
                'options' => ['multiple' => false],
                'validations' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
                'order' => 3,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'is_default' => true,
            ],
        ];

        foreach ($defaultFields as $fieldData) {
            ContentTypeField::firstOrCreate(
                [
                    'content_type_id' => $contentType->id,
                    'api_id' => $fieldData['api_id'],
                ],
                $fieldData
            );
        }
    }

    private function syncFieldsJson(ContentType $contentType): void
    {
        $contentType->load(['contentTypeFields' => fn ($query) => $query->orderBy('order')]);

        $orderedFields = $contentType->contentTypeFields->map(fn (ContentTypeField $field) => [
            'id' => (string) $field->id,
            'name' => $field->name,
            'api_id' => $field->api_id,
            'type' => $field->type,
            'options' => $field->options,
            'validations' => $field->validations,
            'order' => $field->order,
            'is_required' => $field->is_required,
            'is_unique' => $field->is_unique,
            'is_translatable' => $field->is_translatable,
            'is_default' => $field->is_default,
        ])->values()->all();

        $contentType->update(['fields' => $orderedFields]);
    }
}
