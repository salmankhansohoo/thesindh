<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ContentTypeImportExportService
{
    public const SCHEMA_VERSION = 1;

    /**
     * Build a portable JSON payload for a content type.
     */
    public function export(ContentType $contentType): array
    {
        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        return [
            'schema_version' => self::SCHEMA_VERSION,
            'exported_at' => now()->toIso8601String(),
            'content_type' => [
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'description' => $contentType->description,
                'icon' => $contentType->icon,
                'options' => $contentType->options,
                'container_settings' => $contentType->container_settings,
                'is_translatable' => $contentType->is_translatable,
                'is_published' => $contentType->is_published,
                'url_pattern' => $contentType->url_pattern,
                'is_frontend_enabled' => $contentType->is_frontend_enabled,
                'pagebuilder_enabled' => $contentType->pagebuilder_enabled,
                'supports_categories' => $contentType->supports_categories,
                'supports_tags' => $contentType->supports_tags,
                'category_settings' => $contentType->category_settings,
                'tag_settings' => $contentType->tag_settings,
                'related_content_types' => $contentType->related_content_types,
                'filter_settings' => $contentType->filter_settings,
                'collection_settings' => $contentType->collection_settings,
                'fields' => $contentType->contentTypeFields->map(function ($field) {
                    return [
                        'name' => $field->name,
                        'api_id' => $field->api_id,
                        'type' => $field->type,
                        'options' => $field->options ?? [],
                        'validations' => $field->validations ?? [],
                        'order' => $field->order,
                        'is_required' => $field->is_required,
                        'is_unique' => $field->is_unique,
                        'is_translatable' => $field->is_translatable,
                        'is_default' => $field->is_default,
                    ];
                })->values()->all(),
            ],
        ];
    }

    /**
     * Create a content type from an exported JSON payload.
     *
     * @param  array<string, mixed>  $payload
     * @param  array<string, mixed>  $overrides
     */
    public function import(array $payload, array $overrides = []): ContentType
    {
        $data = $this->normalizePayload($payload);

        $name = $overrides['name'] ?? $data['name'];
        $apiId = $overrides['api_id'] ?? $data['api_id'];

        if (empty($name) || empty($apiId)) {
            throw ValidationException::withMessages([
                'name' => 'A name is required to import this content type.',
                'api_id' => 'An API ID is required to import this content type.',
            ]);
        }

        if (! preg_match('/^[a-z][a-z0-9_]*$/', (string) $apiId)) {
            throw ValidationException::withMessages([
                'api_id' => 'The API ID may only contain lowercase letters, numbers and underscores, and must start with a letter.',
            ]);
        }

        if (ContentType::where('api_id', $apiId)->exists()) {
            throw ValidationException::withMessages([
                'api_id' => 'A content type with this API ID already exists.',
            ]);
        }

        $kind = $data['kind'] ?? 'collection';
        $tableName = $kind === 'single'
            ? 'content_single_'.$apiId
            : 'content_'.$apiId;

        $nextOrder = (int) ContentType::max('order') + 1;

        $isTranslatable = $overrides['is_translatable'] ?? $data['is_translatable'] ?? false;
        $isPublished = $overrides['is_published'] ?? false;
        $supportsCategories = $overrides['supports_categories'] ?? $data['supports_categories'] ?? false;
        $supportsTags = $overrides['supports_tags'] ?? $data['supports_tags'] ?? false;

        $contentType = DB::transaction(function () use ($data, $overrides, $name, $apiId, $tableName, $nextOrder, $kind, $isTranslatable, $isPublished, $supportsCategories, $supportsTags) {
            $contentType = ContentType::create([
                'name' => $name,
                'api_id' => $apiId,
                'singular_name' => $overrides['singular_name'] ?? $data['singular_name'] ?? $name,
                'plural_name' => $overrides['plural_name'] ?? $data['plural_name'] ?? $name.'s',
                'kind' => $kind,
                'description' => $data['description'] ?? '',
                'icon' => $data['icon'] ?? null,
                'options' => $data['options'] ?? null,
                'fields' => [],
                'container_settings' => $data['container_settings'] ?? null,
                'table_name' => $tableName,
                'is_translatable' => $isTranslatable,
                'frontend_slug' => null,
                'url_pattern' => $data['url_pattern'] ?? null,
                'is_frontend_enabled' => $data['is_frontend_enabled'] ?? true,
                'pagebuilder_enabled' => $data['pagebuilder_enabled'] ?? false,
                'is_published' => $isPublished,
                'is_system' => false,
                'created_by' => Auth::id(),
                'updated_by' => Auth::id(),
                'order' => $nextOrder,
                'supports_categories' => $supportsCategories,
                'supports_tags' => $supportsTags,
                'category_settings' => $supportsCategories ? ($data['category_settings'] ?? null) : null,
                'tag_settings' => $supportsTags ? ($data['tag_settings'] ?? null) : null,
                'related_content_types' => $data['related_content_types'] ?? null,
                'filter_settings' => $data['filter_settings'] ?? null,
                'collection_settings' => $data['collection_settings'] ?? null,
            ]);

            foreach ($data['fields'] as $index => $fieldData) {
                ContentTypeField::create([
                    'content_type_id' => $contentType->id,
                    'name' => $fieldData['name'],
                    'api_id' => $fieldData['api_id'],
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? [],
                    'validations' => $fieldData['validations'] ?? [],
                    'order' => $fieldData['order'] ?? $index,
                    'is_required' => $fieldData['is_required'] ?? false,
                    'is_unique' => $fieldData['is_unique'] ?? false,
                    'is_translatable' => $fieldData['is_translatable'] ?? false,
                    'is_default' => $fieldData['is_default'] ?? false,
                ]);
            }

            return $contentType;
        });

        $contentType->load(['contentTypeFields' => function ($query) {
            $query->orderBy('order');
        }]);

        $orderedFields = $contentType->contentTypeFields->map(function ($field) {
            return [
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
            ];
        })->toArray();

        $contentType->update(['fields' => $orderedFields]);
        $contentType->createDynamicTable();

        return $contentType;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function normalizePayload(array $payload): array
    {
        if (! isset($payload['content_type']) || ! is_array($payload['content_type'])) {
            throw ValidationException::withMessages([
                'file' => 'Invalid export file: missing content_type object.',
            ]);
        }

        $version = $payload['schema_version'] ?? null;
        if ($version !== self::SCHEMA_VERSION) {
            throw ValidationException::withMessages([
                'file' => 'Unsupported export version. Expected schema version '.self::SCHEMA_VERSION.'.',
            ]);
        }

        $data = $payload['content_type'];

        if (! isset($data['fields']) || ! is_array($data['fields']) || count($data['fields']) === 0) {
            throw ValidationException::withMessages([
                'file' => 'Invalid export file: at least one field is required.',
            ]);
        }

        foreach ($data['fields'] as $index => $field) {
            if (! is_array($field) || empty($field['name']) || empty($field['api_id']) || empty($field['type'])
                || ! preg_match('/^[a-z][a-z0-9_]*$/', (string) $field['api_id'])) {
                throw ValidationException::withMessages([
                    'file' => 'Invalid field definition at index '.$index.'.',
                ]);
            }
        }

        if (! in_array($data['kind'] ?? 'collection', ['collection', 'single'], true)) {
            throw ValidationException::withMessages([
                'file' => 'Invalid content type kind. Must be collection or single.',
            ]);
        }

        return $data;
    }
}
