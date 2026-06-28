<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\ContentTypeField;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ContentTypeService
{
    /**
     * Create a new content type with fields.
     */
    public function createContentType(array $data): ContentType
    {
        DB::beginTransaction();

        try {
            // Generate API ID if not provided
            if (empty($data['api_id'])) {
                $data['api_id'] = Str::snake($data['name']);
            }

            // Generate table name
            $data['table_name'] = 'content_'.$data['api_id'];

            // Create content type
            $contentType = ContentType::create([
                'name' => $data['name'],
                'api_id' => $data['api_id'],
                'singular_name' => $data['singular_name'] ?? $data['name'],
                'plural_name' => $data['plural_name'] ?? Str::plural($data['name']),
                'kind' => $data['kind'] ?? 'collection',
                'table_name' => $data['table_name'],
                'description' => $data['description'] ?? '',
                'options' => $data['options'] ?? [],
                'fields' => [],
                'is_translatable' => $data['is_translatable'] ?? false,
                'is_frontend_enabled' => $data['is_frontend_enabled'] ?? true,
                'pagebuilder_enabled' => $data['pagebuilder_enabled'] ?? true,
                'is_published' => $data['is_published'] ?? true,
                'created_by' => Auth::id(),
                'updated_by' => Auth::id(),
            ]);

            // Create fields
            if (! empty($data['fields'])) {
                foreach ($data['fields'] as $index => $fieldData) {
                    $this->createField($contentType, $fieldData, $index);
                }
            }

            // Create dynamic table
            $this->createDynamicTable($contentType);

            DB::commit();

            return $contentType->fresh(['contentTypeFields']);

        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Update a content type.
     */
    public function updateContentType(ContentType $contentType, array $data): ContentType
    {
        DB::beginTransaction();

        try {
            // Update content type
            $contentType->update([
                'name' => $data['name'],
                'singular_name' => $data['singular_name'] ?? $data['name'],
                'plural_name' => $data['plural_name'] ?? Str::plural($data['name']),
                'description' => $data['description'] ?? '',
                'options' => $data['options'] ?? [],
                'is_translatable' => $data['is_translatable'] ?? false,
                'updated_by' => Auth::id(),
            ]);

            // Update fields
            if (isset($data['fields'])) {
                // Delete existing fields
                $contentType->contentTypeFields()->delete();

                // Create new fields
                foreach ($data['fields'] as $index => $fieldData) {
                    $this->createField($contentType, $fieldData, $index);
                }

                // Update dynamic table
                $this->updateDynamicTable($contentType);
            }

            DB::commit();

            return $contentType->fresh(['contentTypeFields']);

        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Delete a content type.
     */
    public function deleteContentType(ContentType $contentType): bool
    {
        DB::beginTransaction();

        try {
            // Drop dynamic table
            $this->dropDynamicTable($contentType);

            // Delete content type permanently (cascades to fields and contents)
            $contentType->forceDelete();

            DB::commit();

            return true;

        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Create a field for a content type.
     */
    private function createField(ContentType $contentType, array $fieldData, int $order): ContentTypeField
    {
        return ContentTypeField::create([
            'content_type_id' => $contentType->id,
            'name' => $fieldData['name'],
            'api_id' => $fieldData['api_id'] ?? Str::snake($fieldData['name']),
            'type' => $fieldData['type'],
            'options' => $fieldData['options'] ?? [],
            'validations' => $fieldData['validations'] ?? [],
            'order' => $order,
            'is_required' => $fieldData['is_required'] ?? false,
            'is_unique' => $fieldData['is_unique'] ?? false,
            'is_translatable' => $fieldData['is_translatable'] ?? false,
        ]);
    }

    /**
     * Create dynamic table for content type.
     */
    private function createDynamicTable(ContentType $contentType): void
    {
        if (Schema::hasTable($contentType->table_name)) {
            return;
        }

        Schema::create($contentType->table_name, function ($table) use ($contentType) {
            $table->id();

            // Add fields based on content type definition
            foreach ($contentType->contentTypeFields as $field) {
                $this->addFieldToTable($table, $field);
            }

            // Standard tracking fields
            $table->enum('status', ['draft', 'trash', 'published', 'archived'])->default('draft');
            $table->boolean('is_featured')->default(false);
            $table->unsignedBigInteger('view_count')->default(0);
            $table->string('comments_override', 16)->nullable();
            $table->json('seo_settings')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->unsignedBigInteger('published_by')->nullable();
            $table->timestamps();

            // Foreign keys
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('published_by')->references('id')->on('users')->onDelete('set null');

            // Indexes
            $table->index('status');
            $table->index('is_featured');
            $table->index('published_at');
        });
    }

    /**
     * Update dynamic table structure.
     */
    private function updateDynamicTable(ContentType $contentType): void
    {
        if (! Schema::hasTable($contentType->table_name)) {
            $this->createDynamicTable($contentType);

            return;
        }

        // ── Ensure all system columns exist (idempotent) ───────────────────
        $this->ensureSystemColumns($contentType->table_name);

        // Get existing columns
        $existingColumns = Schema::getColumnListing($contentType->table_name);
        $systemColumns = ['id', 'status', 'is_featured', 'view_count', 'comments_override', 'seo_settings', 'created_by', 'updated_by', 'published_at', 'published_by', 'created_at', 'updated_at'];
        $currentFieldColumns = array_diff($existingColumns, $systemColumns);

        // Get new field columns
        $newFieldColumns = $contentType->contentTypeFields->pluck('api_id')->toArray();

        // Drop columns that are no longer needed
        $columnsToRemove = array_diff($currentFieldColumns, $newFieldColumns);
        if (! empty($columnsToRemove)) {
            Schema::table($contentType->table_name, function ($table) use ($columnsToRemove) {
                $table->dropColumn($columnsToRemove);
            });
        }

        // Add new columns
        $columnsToAdd = array_diff($newFieldColumns, $currentFieldColumns);
        if (! empty($columnsToAdd)) {
            Schema::table($contentType->table_name, function ($table) use ($contentType, $columnsToAdd) {
                foreach ($contentType->contentTypeFields as $field) {
                    if (in_array($field->api_id, $columnsToAdd)) {
                        $this->addFieldToTable($table, $field);
                    }
                }
            });
        }
    }

    /**
     * Drop dynamic table.
     */
    private function dropDynamicTable(ContentType $contentType): void
    {
        if (Schema::hasTable($contentType->table_name)) {
            Schema::dropIfExists($contentType->table_name);
        }
    }

    /**
     * Ensure every required system column exists on a content-type table.
     * This is idempotent — safe to call on every content-type save.
     */
    private function ensureSystemColumns(string $tableName): void
    {
        $required = [
            'is_featured'      => fn ($t) => $t->boolean('is_featured')->default(false),
            'view_count'       => fn ($t) => $t->unsignedBigInteger('view_count')->default(0),
            'comments_override'=> fn ($t) => $t->string('comments_override', 16)->nullable(),
            'seo_settings'     => fn ($t) => $t->json('seo_settings')->nullable(),
            'created_by'       => fn ($t) => $t->unsignedBigInteger('created_by')->nullable(),
            'updated_by'       => fn ($t) => $t->unsignedBigInteger('updated_by')->nullable(),
            'published_at'     => fn ($t) => $t->timestamp('published_at')->nullable(),
            'published_by'     => fn ($t) => $t->unsignedBigInteger('published_by')->nullable(),
        ];

        $missing = array_filter(
            $required,
            fn ($_, $col) => ! Schema::hasColumn($tableName, $col),
            ARRAY_FILTER_USE_BOTH
        );

        if (empty($missing)) {
            return;
        }

        Schema::table($tableName, function ($table) use ($missing) {
            foreach ($missing as $callback) {
                $callback($table);
            }
        });

        // Foreign keys for user-reference columns (ignore if already exists)
        foreach (['created_by', 'updated_by', 'published_by'] as $fkCol) {
            if (! isset($missing[$fkCol])) {
                continue;
            }
            try {
                Schema::table($tableName, function ($table) use ($fkCol) {
                    $table->foreign($fkCol)->references('id')->on('users')->onDelete('set null');
                });
            } catch (\Throwable) {
                // Already exists — safe to ignore
            }
        }

        if (isset($missing['published_at'])) {
            try {
                Schema::table($tableName, function ($table) {
                    $table->index('published_at');
                });
            } catch (\Throwable) {
                // Already exists — safe to ignore
            }
        }
    }

    /**
     * Add a field to the table based on field type.
     */
    private function addFieldToTable($table, ContentTypeField $field): void
    {
        $column = null;

        switch ($field->type) {
            case 'text':
            case 'string':
                $maxLength = $field->options['max_length'] ?? 255;
                $column = $table->string($field->api_id, $maxLength);
                break;

            case 'textarea':
            case 'longtext':
                $column = $table->text($field->api_id);
                break;

            case 'richtext':
            case 'markdown':
                $column = $table->longText($field->api_id);
                break;

            case 'number':
            case 'integer':
                $column = $table->integer($field->api_id);
                break;

            case 'decimal':
            case 'float':
                $precision = $field->options['precision'] ?? 8;
                $scale = $field->options['scale'] ?? 2;
                $column = $table->decimal($field->api_id, $precision, $scale);
                break;

            case 'boolean':
                $column = $table->boolean($field->api_id)->default(false);
                break;

            case 'date':
                $column = $table->date($field->api_id);
                break;

            case 'datetime':
                $column = $table->dateTime($field->api_id);
                break;

            case 'time':
                $column = $table->time($field->api_id);
                break;

            case 'json':
                $column = $table->json($field->api_id);
                break;

            case 'email':
                $column = $table->string($field->api_id, 255);
                break;

            case 'url':
                $column = $table->string($field->api_id, 2048);
                break;

            case 'media':
                $column = $table->string($field->api_id); // Store media UUID/ID
                break;

            case 'relation':
                $column = $table->unsignedBigInteger($field->api_id);
                if (isset($field->options['target_table'])) {
                    $table->foreign($field->api_id)
                        ->references('id')
                        ->on($field->options['target_table'])
                        ->onDelete('set null');
                }
                break;

            case 'slug':
                $column = $table->string($field->api_id)->unique();
                break;

            case 'enumeration':
                $values = $field->options['values'] ?? ['active', 'inactive'];
                $column = $table->enum($field->api_id, $values);
                break;

            default:
                $column = $table->text($field->api_id);
                break;
        }

        if ($column) {
            if (! $field->is_required) {
                $column->nullable();
            }

            if ($field->is_unique && $field->type !== 'slug') {
                $column->unique();
            }

            if (isset($field->options['default'])) {
                $column->default($field->options['default']);
            }
        }
    }

    /**
     * Get field validation rules.
     */
    public function getFieldValidationRules(ContentTypeField $field, $isUpdate = false, $currentId = null): array
    {
        $rules = [];

        if ($field->is_required) {
            $rules[] = 'required';
        } else {
            $rules[] = 'nullable';
        }

        switch ($field->type) {
            case 'text':
            case 'textarea':
                $rules[] = 'string';
                if (isset($field->options['max_length'])) {
                    $rules[] = 'max:'.$field->options['max_length'];
                }
                if (isset($field->options['min_length'])) {
                    $rules[] = 'min:'.$field->options['min_length'];
                }
                break;

            case 'richtext':
                $rules[] = 'string';
                break;

            case 'number':
                $rules[] = 'integer';
                if (isset($field->options['min'])) {
                    $rules[] = 'min:'.$field->options['min'];
                }
                if (isset($field->options['max'])) {
                    $rules[] = 'max:'.$field->options['max'];
                }
                break;

            case 'decimal':
                $rules[] = 'numeric';
                if (isset($field->options['min'])) {
                    $rules[] = 'min:'.$field->options['min'];
                }
                if (isset($field->options['max'])) {
                    $rules[] = 'max:'.$field->options['max'];
                }
                break;

            case 'boolean':
                $rules[] = 'boolean';
                break;

            case 'date':
                $rules[] = 'date';
                break;

            case 'datetime':
                $rules[] = 'date';
                break;

            case 'time':
                $rules[] = 'date_format:H:i';
                break;

            case 'email':
                $rules[] = 'email';
                break;

            case 'url':
                $rules[] = 'url';
                break;

            case 'json':
                $rules[] = 'json';
                break;

            case 'media':
                if (isset($field->options['multiple']) && $field->options['multiple']) {
                    $rules[] = 'array';
                } else {
                    $rules[] = 'string';
                }
                break;

            case 'gallery':
                $rules[] = 'array';
                break;

            case 'enumeration':
                if (isset($field->options['values'])) {
                    $values = implode(',', $field->options['values']);
                    $rules[] = 'in:'.$values;
                }
                break;

            case 'slug':
                $rules[] = 'string';
                $rules[] = 'regex:/^[a-z0-9-]+$/';
                break;
        }

        // Handle unique validation
        if ($field->is_unique) {
            $contentType = $field->contentType;
            $uniqueRule = 'unique:'.$contentType->table_name.','.$field->api_id;

            if ($isUpdate && $currentId) {
                $uniqueRule .= ','.$currentId;
            }

            $rules[] = $uniqueRule;
        }

        // Add custom validations
        if (! empty($field->validations)) {
            $rules = array_merge($rules, $field->validations);
        }

        return $rules;
    }

    /**
     * Get all available content types for frontend consumption.
     */
    public function getPublishedContentTypes(): array
    {
        return ContentType::where('is_published', true)
            ->with(['contentTypeFields' => function ($query) {
                $query->orderBy('order');
            }])
            ->get()
            ->map(function ($contentType) {
                return [
                    'id' => $contentType->id,
                    'name' => $contentType->name,
                    'api_id' => $contentType->api_id,
                    'singular_name' => $contentType->singular_name,
                    'plural_name' => $contentType->plural_name,
                    'kind' => $contentType->kind,
                    'is_translatable' => $contentType->is_translatable,
                    'fields' => $contentType->contentTypeFields->map(function ($field) {
                        return [
                            'name' => $field->name,
                            'api_id' => $field->api_id,
                            'type' => $field->type,
                            'is_required' => $field->is_required,
                            'is_translatable' => $field->is_translatable,
                            'options' => $field->options,
                        ];
                    }),
                ];
            })
            ->toArray();
    }
}
