<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use App\Traits\HasFrontendUrl;
use App\Traits\Translatable;
use OwenIt\Auditing\Contracts\Auditable;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ContentType extends Model implements Auditable
{
    use HasFactory, HasFrontendUrl, \OwenIt\Auditing\Auditable, SoftDeletes, Translatable;

    protected $translatable = [
        'name',
        'singular_name',
        'plural_name',
        'description',
    ];

    /**
     * Columns every content table has besides its fields. They are never dropped
     * and can't be used as field keys.
     */
    public const SYSTEM_COLUMNS = [
        'id', 'slug', 'status', 'is_featured', 'view_count', 'comments_override', 'seo_settings',
        'created_by', 'updated_by', 'published_at', 'first_published_at', 'published_by', 'created_at', 'updated_at', 'deleted_at',
    ];

    protected $fillable = [
        'name',
        'api_id',
        'singular_name',
        'plural_name',
        'kind',
        'table_name',
        'description',
        'options',
        'icon',
        'fields',
        'container_settings',
        'is_translatable',
        'is_published',
        'is_api_enabled',
        'pagebuilder_enabled',
        'created_by',
        'updated_by',
        'frontend_slug',
        'url_pattern',
        'is_frontend_enabled',
        'seo_settings',
        'status',
        'published_at',
        'published_by',
        'deleted_at',
        'order',
        'supports_categories',
        'supports_tags',
        'category_settings',
        'tag_settings',
        'related_content_types',
        'filter_settings',
        'collection_settings',
        'is_system',
    ];

    protected $casts = [
        'options' => 'array',
        'fields' => 'array',
        'container_settings' => 'array',
        'seo_settings' => 'array',
        'is_translatable' => 'boolean',
        'is_published' => 'boolean',
        'is_api_enabled' => 'boolean',
        'is_frontend_enabled' => 'boolean',
        'published_at' => 'datetime',
        'supports_categories' => 'boolean',
        'supports_tags' => 'boolean',
        'category_settings' => 'array',
        'tag_settings' => 'array',
        'related_content_types' => 'array',
        'filter_settings' => 'array',
        'collection_settings' => 'array',
    ];

    /**
     * Boot the model.
     */
    protected static function booted()
    {
        static::creating(function ($contentType) {
            if (empty($contentType->table_name)) {
                $contentType->table_name = 'content_' . $contentType->api_id;
            }

            // Set default empty array for fields if not provided
            if (is_null($contentType->fields)) {
                $contentType->fields = [];
            }
        });

        static::created(function ($contentType) {
            // Don't create table automatically - let the controller handle it
            // $contentType->createDynamicTable();
            $contentType->clearRouteCache();
        });

        static::updated(function ($contentType) {
            if ($contentType->isDirty('fields')) {
                $contentType->updateDynamicTable();
            }
            
            // Clear route cache when frontend settings change
            if ($contentType->isDirty(['is_frontend_enabled', 'frontend_slug', 'url_pattern'])) {
                $contentType->clearRouteCache();
            }
        });

        static::deleting(function ($contentType) {
            // Built-in types (History, Culture, Geography) hold the site's core content.
            if ($contentType->is_system) {
                return false;
            }
        });

        static::deleted(function ($contentType) {
            $contentType->clearRouteCache();
        });

        // Only a permanent delete removes the entries table; a soft delete keeps every entry.
        static::forceDeleted(function ($contentType) {
            $contentType->dropDynamicTable();
        });
    }

    /**
     * Get the route key for the model.
     */
    public function getRouteKeyName(): string
    {
        return 'api_id';
    }

    /**
     * Resolve route binding for both api_id and id
     */
    public function resolveRouteBinding($value, $field = null)
    {
        // If it's numeric, try to find by ID first, then by api_id
        if (is_numeric($value)) {
            $model = $this->where('id', $value)->first();
            if ($model) {
                return $model;
            }
        }
        
        // Otherwise, try to find by api_id (default behavior)
        return $this->where('api_id', $value)->first();
    }

    /**
     * Get the frontend slug for URL generation.
     */
    public function getFrontendSlug(): string
    {
        return $this->frontend_slug ?: $this->api_id;
    }

    /**
     * Generate frontend URL pattern for entries.
     */
    public function getFrontendUrlPattern(): string
    {
        if ($this->url_pattern) {
            return $this->url_pattern;
        }

        // Default pattern based on content type
        return "/{$this->getFrontendSlug()}/{slug}";
    }

    /**
     * Generate frontend index URL.
     */
    public function getFrontendIndexUrl(): string
    {
        return "/{$this->getFrontendSlug()}";
    }

    /**
     * Get the fields for this content type.
     */
    public function contentTypeFields(): HasMany
    {
        return $this->hasMany(ContentTypeField::class)->orderBy('order');
    }

    /**
     * Get the dynamic contents for this content type.
     */
    public function contentManagers(): HasMany
    {
        return $this->hasMany(ContentManager::class);
    }

    /**
     * Alias for dynamicContents to be used in counts.
     */
    public function entries(): HasMany
    {
        return $this->hasMany(ContentManager::class);
    }

    /**
     * Get the user who created this content type.
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who last updated this content type.
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Get the user who published this content type.
     */
    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    /**
     * Check if this is a collection type.
     */
    public function isCollection(): bool
    {
        return $this->kind === 'collection';
    }

    /**
     * Check if this is a single type.
     */
    public function isSingle(): bool
    {
        return $this->kind === 'single';
    }

    /**
     * Create the dynamic table for this content type.
     */
    public function createDynamicTable(): void
    {
        if (Schema::hasTable($this->table_name)) {
            return;
        }

        Schema::create($this->table_name, function ($table) {
            $table->id();

            // Add fields based on content type definition from JSON column
            foreach ($this->fieldsWithoutSystemColumns() as $fieldData) {
                $this->addFieldToTableFromArray($table, $fieldData);
            }

            // Add slug column (without after() clause for CREATE TABLE)
            $table->string('slug')->nullable()->unique();

            // Standard tracking fields
            $table->enum('status', ['draft', 'trash', 'published', 'archived'])->default('draft');
            $table->boolean('is_featured')->default(false);
            $table->unsignedBigInteger('view_count')->default(0);
            $table->string('comments_override', 16)->nullable();
            $table->json('seo_settings')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamp('first_published_at')->nullable();
            $table->unsignedBigInteger('published_by')->nullable();
            $table->timestamps();
            $table->timestamp('deleted_at')->nullable();

            // Foreign keys
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('published_by')->references('id')->on('users')->onDelete('set null');

            // Indexes
            $table->index('status');
            $table->index('is_featured');
            $table->index('view_count');
            $table->index('published_at');
            $table->index('slug');
        });
    }

    /**
     * Add any system column an older table is missing (is_featured, view_count, comments_override, first_published_at).
     */
    public function ensureSystemColumns(): void
    {
        if (! Schema::hasTable($this->table_name)) {
            return;
        }

        $tableName = $this->table_name;

        Schema::table($tableName, function ($table) use ($tableName) {
            if (! Schema::hasColumn($tableName, 'is_featured')) {
                $table->boolean('is_featured')->default(false)->index();
            }
            if (! Schema::hasColumn($tableName, 'view_count')) {
                $table->unsignedBigInteger('view_count')->default(0)->index();
            }
            if (! Schema::hasColumn($tableName, 'comments_override')) {
                $table->string('comments_override', 16)->nullable();
            }
            if (! Schema::hasColumn($tableName, 'first_published_at')) {
                $table->timestamp('first_published_at')->nullable();
            }
        });
    }

    /**
     * Finish creating a new type: copy its field rows into the fields JSON and create the
     * entries table. If the table can't be created, the new type is removed again, so no
     * type is ever left without a table.
     */
    public function createTableOrDiscard(): void
    {
        try {
            $this->syncFieldsJsonFromRows();
            $this->createDynamicTable();
        } catch (\Throwable $e) {
            if (! $this->is_system) {
                $this->contentTypeFields()->delete();
                $this->forceDelete();
            }

            throw $e;
        }
    }

    /**
     * Rewrite the fields JSON from the content_type_fields rows, in field order.
     */
    public function syncFieldsJsonFromRows(): void
    {
        $this->load(['contentTypeFields' => fn ($query) => $query->orderBy('order')]);

        $this->update([
            'fields' => $this->contentTypeFields->map(fn (ContentTypeField $field) => [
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
            ])->toArray(),
        ]);
    }

    public static function isSystemColumn(string $column): bool
    {
        return in_array($column, self::SYSTEM_COLUMNS, true);
    }

    /**
     * Field definitions that get their own column. A field whose key matches a system
     * column (older types defined "slug" or "published_at" as fields) uses that column instead.
     */
    private function fieldsWithoutSystemColumns(): array
    {
        return array_values(array_filter(
            $this->fields ?? [],
            fn (array $field) => ! self::isSystemColumn($field['api_id'] ?? ''),
        ));
    }

    public function hasEntries(): bool
    {
        return Schema::hasTable($this->table_name) && DB::table($this->table_name)->exists();
    }

    /**
     * Problems with a submitted field list, as messages keyed like validation errors ("fields.2.api_id").
     *
     * Rejects new fields named after system columns, duplicate keys and, once entries exist,
     * renaming an existing field's key (its column holds that field's content).
     *
     * @param  array<int, array<string, mixed>>  $fields
     * @return array<string, string>
     */
    public static function fieldKeyErrors(array $fields, ?self $contentType = null): array
    {
        $errors = [];
        $seen = [];

        // Current keys by field id, as the field editor sends ids back with each field.
        $currentKeys = $contentType
            ? $contentType->contentTypeFields()->pluck('api_id', 'id')->mapWithKeys(fn ($key, $id) => [(string) $id => $key])->all()
            : [];
        $lockKeys = $contentType && $contentType->hasEntries();

        foreach (array_values($fields) as $index => $field) {
            $key = (string) ($field['api_id'] ?? '');
            $previous = $currentKeys[(string) ($field['id'] ?? '')] ?? null;
            $errorKey = "fields.{$index}.api_id";

            if (self::isSystemColumn($key) && $previous !== $key) {
                $errors[$errorKey] = "“{$key}” is used by the system for every entry. Choose a different field key.";
            } elseif (isset($seen[$key])) {
                $errors[$errorKey] = "The field key “{$key}” is used more than once.";
            } elseif ($lockKeys && $previous !== null && $previous !== $key) {
                $errors[$errorKey] = "“{$previous}” can't be renamed to “{$key}” because entries already store content under it. Keep the key and change only the display name, or add a new field.";
            }

            $seen[$key] = true;
        }

        return $errors;
    }

    /**
     * Update the dynamic table structure.
     */
    public function updateDynamicTable(): void
    {
        if (!Schema::hasTable($this->table_name)) {
            $this->createDynamicTable();
            return;
        }

        $fields = $this->fieldsWithoutSystemColumns();
        $fieldApiIds = array_column($fields, 'api_id');

        // 1. Columns of removed or renamed fields are kept, so their content is never lost.
        //    They only become optional, so new entries can still be saved without them.
        foreach (Schema::getColumns($this->table_name) as $column) {
            $isOrphaned = ! in_array($column['name'], $fieldApiIds, true) && ! self::isSystemColumn($column['name']);

            if ($isOrphaned && ! $column['nullable'] && $column['default'] === null) {
                $this->makeColumnNullable($column);
            }
        }

        // 2. Add new columns in the correct order, and reorder existing columns if needed (MySQL only)
        $lastColumn = null;
        foreach ($fields as $fieldData) {
            $api_id = $fieldData['api_id'];
            if (!Schema::hasColumn($this->table_name, $api_id)) {
                // Add new column after $lastColumn
                Schema::table($this->table_name, function ($table) use ($fieldData, $lastColumn) {
                    $this->addFieldToTableFromArray($table, $fieldData, $lastColumn);
                });
            } else {
                // Reorder existing column if needed (MySQL only)
                if (env('DB_CONNECTION') === 'mysql' && $lastColumn) {
                    $type = $fieldData['type'];
                    $options = $fieldData['options'] ?? [];
                    $is_required = $fieldData['is_required'] ?? false;
                    $is_unique = $fieldData['is_unique'] ?? false;
                    $sqlType = $this->getMySQLColumnType($type, $options);
                    $nullable = $is_required ? 'NOT NULL' : 'NULL';
                    $unique = $is_unique ? 'UNIQUE' : '';
                    $default = isset($options['default']) ? (is_string($options['default']) ? "DEFAULT '" . addslashes($options['default']) . "'" : "DEFAULT " . $options['default']) : '';
                    $after = $lastColumn ? "AFTER `$lastColumn`" : '';
                    foreach ([$this->table_name, $api_id, $lastColumn] as $identifier) {
                        if (! preg_match('/^[A-Za-z][A-Za-z0-9_]*$/', (string) $identifier)) {
                            throw new \InvalidArgumentException("Unsafe column or table name: {$identifier}");
                        }
                    }
                    $sql = "ALTER TABLE `{$this->table_name}` MODIFY COLUMN `{$api_id}` {$sqlType} {$nullable} {$unique} {$default} {$after}";
                    DB::statement($sql);
                }
            }
            $lastColumn = $api_id;
        }
    }

    /**
     * Let a kept column of a removed required field accept NULL, keeping its type and length.
     *
     * @param  array{name: string, type_name: string, type: string}  $column
     */
    private function makeColumnNullable(array $column): void
    {
        $typeName = strtolower($column['type_name']);
        $fullType = strtolower($column['type']);
        $unsigned = str_contains($fullType, 'unsigned');
        preg_match('/\((\d+)(?:\s*,\s*(\d+))?\)/', $fullType, $size);

        $definition = match (true) {
            in_array($typeName, ['varchar', 'char', 'enum', 'set'], true) => ['string', (int) ($size[1] ?? 255)],
            in_array($typeName, ['text', 'tinytext', 'mediumtext'], true) => ['text'],
            $typeName === 'longtext' => ['longText'],
            $typeName === 'bigint' => [$unsigned ? 'unsignedBigInteger' : 'bigInteger'],
            in_array($typeName, ['int', 'integer', 'mediumint', 'smallint'], true) => [$unsigned ? 'unsignedInteger' : 'integer'],
            in_array($typeName, ['tinyint', 'boolean', 'bool'], true) => ['boolean'],
            in_array($typeName, ['decimal', 'numeric'], true) => ['decimal', (int) ($size[1] ?? 8), (int) ($size[2] ?? 2)],
            in_array($typeName, ['float', 'double', 'real'], true) => ['double'],
            in_array($typeName, ['date', 'datetime', 'timestamp', 'time', 'json'], true) => [match ($typeName) {
                'datetime' => 'dateTime',
                default => $typeName,
            }],
            default => null,
        };

        if ($definition === null) {
            Log::warning("Content table {$this->table_name}: column {$column['name']} ({$column['type']}) kept as NOT NULL; type not recognised.");

            return;
        }

        $method = array_shift($definition);

        Schema::table($this->table_name, function ($table) use ($method, $definition, $column) {
            $table->{$method}($column['name'], ...$definition)->nullable()->change();
        });
    }

    // Helper to get MySQL column type string for reordering
    private function getMySQLColumnType($type, $options = [])
    {
        switch ($type) {
            case 'text':
            case 'string':
                $maxLength = $options['max_length'] ?? 255;
                return "varchar($maxLength)";
            case 'textarea':
            case 'longtext':
                return "text";
            case 'richtext':
            case 'markdown':
                return "longtext";
            case 'number':
            case 'integer':
                return "int";
            case 'decimal':
            case 'float':
                $precision = $options['precision'] ?? 8;
                $scale = $options['scale'] ?? 2;
                return "decimal($precision,$scale)";
            case 'boolean':
                return "tinyint(1)";
            case 'date':
                return "date";
            case 'datetime':
                return "datetime";
            case 'time':
                return "time";
            case 'json':
                return "json";
            case 'email':
                return "varchar(255)";
            case 'url':
                return "varchar(2048)";
            case 'media':
                return "varchar(255)";
            case 'relation':
                return "bigint unsigned";
            case 'slug':
                return "varchar(255)";
            case 'enumeration':
                $values = $options['values'] ?? ['active', 'inactive'];
                $enumVals = implode(",", array_map(function($v) { return "'".addslashes($v)."'"; }, $values));
                return "enum($enumVals)";
            default:
                return "text";
        }
    }

    /**
     * Drop the dynamic table.
     */
    public function dropDynamicTable(): void
    {
        if (Schema::hasTable($this->table_name)) {
            Schema::dropIfExists($this->table_name);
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
            if (!$field->is_required) {
                $column->nullable();
            }

            if ($field->is_unique) {
                $column->unique();
            }

            if (isset($field->options['default'])) {
                $column->default($field->options['default']);
            }
        }
    }

    /**
     * Add a field to the table based on field type from array data.
     */
    private function addFieldToTableFromArray($table, array $fieldData, $afterColumn = null): void
    {
        $column = null;
        $api_id = $fieldData['api_id'];
        $type = $fieldData['type'];
        $options = $fieldData['options'] ?? [];
        $is_required = $fieldData['is_required'] ?? false;
        $is_unique = $fieldData['is_unique'] ?? false;

        switch ($type) {
            case 'text':
            case 'string':
                $maxLength = $options['max_length'] ?? 255;
                $column = $table->string($api_id, $maxLength);
                break;

            case 'textarea':
            case 'longtext':
                $column = $table->text($api_id);
                break;

            case 'richtext':
            case 'markdown':
                $column = $table->longText($api_id);
                break;

            case 'number':
            case 'integer':
                $column = $table->integer($api_id);
                break;

            case 'decimal':
            case 'float':
                $precision = $options['precision'] ?? 8;
                $scale = $options['scale'] ?? 2;
                $column = $table->decimal($api_id, $precision, $scale);
                break;

            case 'boolean':
                $column = $table->boolean($api_id)->default(false);
                break;

            case 'date':
                $column = $table->date($api_id);
                break;

            case 'datetime':
                $column = $table->dateTime($api_id);
                break;

            case 'time':
                $column = $table->time($api_id);
                break;

            case 'json':
                $column = $table->json($api_id);
                break;

            case 'email':
                $column = $table->string($api_id, 255);
                break;

            case 'url':
                $column = $table->string($api_id, 2048);
                break;

            case 'media':
                $column = $table->string($api_id); // Store media UUID/ID
                break;

            case 'image':
                $column = $table->string($api_id); // Store image UUID/ID
                break;

            case 'gallery':
                $column = $table->json($api_id); // Store array of media UUIDs/IDs
                break;

            case 'relation':
                $column = $table->unsignedBigInteger($api_id);
                if (isset($options['target_table'])) {
                    $table->foreign($api_id)
                          ->references('id')
                          ->on($options['target_table'])
                          ->onDelete('set null');
                }
                break;

            case 'slug':
                $column = $table->string($api_id)->unique();
                break;

            case 'enumeration':
                $values = $options['values'] ?? ['active', 'inactive'];
                $column = $table->enum($api_id, $values);
                break;

            default:
                $column = $table->text($api_id);
                break;
        }

        if ($column) {
            if (!$is_required) {
                $column->nullable();
            }

            if ($is_unique) {
                $column->unique();
            }

            if (isset($options['default'])) {
                $column->default($options['default']);
            }

            if ($afterColumn) {
                $column->after($afterColumn);
            }
        }
    }

    /**
     * Get all entries for this content type.
     */
    public function getEntries()
    {
        if (!Schema::hasTable($this->table_name)) {
            return collect();
        }

        return DB::table($this->table_name)
            ->leftJoin('users as created_users', $this->table_name . '.created_by', '=', 'created_users.id')
            ->leftJoin('users as updated_users', $this->table_name . '.updated_by', '=', 'updated_users.id')
            ->leftJoin('users as published_users', $this->table_name . '.published_by', '=', 'published_users.id')
            ->select([
                $this->table_name . '.*',
                'created_users.name as created_by_name',
                'updated_users.name as updated_by_name',
                'published_users.name as published_by_name',
            ])
            ->get();
    }

    /**
     * Get a single entry for this content type.
     */
    public function getEntry($id)
    {
        if (!Schema::hasTable($this->table_name)) {
            return null;
        }

        return DB::table($this->table_name)
            ->leftJoin('users as created_users', $this->table_name . '.created_by', '=', 'created_users.id')
            ->leftJoin('users as updated_users', $this->table_name . '.updated_by', '=', 'updated_users.id')
            ->leftJoin('users as published_users', $this->table_name . '.published_by', '=', 'published_users.id')
            ->select([
                $this->table_name . '.*',
                'created_users.name as created_by_name',
                'updated_users.name as updated_by_name',
                'published_users.name as published_by_name',
            ])
            ->where($this->table_name . '.id', $id)
            ->first();
    }

    /**
     * Create an entry for this content type.
     */
    public function createEntry(array $data)
    {
        if (!Schema::hasTable($this->table_name)) {
            $this->createDynamicTable();
        }

        // Extract category and tag IDs before creating the entry
        $categoryIds = $data['category_ids'] ?? [];
        $tagIds = $data['tag_ids'] ?? [];
        unset($data['category_ids'], $data['tag_ids']);

        // Get the actual field names from content_type_fields
        $fieldNames = $this->contentTypeFields()->pluck('api_id')->toArray();
        
        // System fields that should always be included
        $systemFields = ['status', 'seo_settings', 'published_at', 'published_by', 'created_by', 'updated_by', 'created_at', 'updated_at', 'slug', 'featured_image'];
        
        // Filter data to only include defined fields and system fields
        $filteredData = [];
        foreach ($data as $key => $value) {
            if (in_array($key, $fieldNames) || in_array($key, $systemFields)) {
                $filteredData[$key] = $value;
            }
        }

        // Ensure seo_settings is a JSON string with only meta_title, meta_description, meta_keywords
        $seo = isset($filteredData['seo_settings']) && is_array($filteredData['seo_settings']) ? $filteredData['seo_settings'] : [];
        $seo_settings = [
            'meta_title' => $seo['meta_title'] ?? ($filteredData['title'] ?? ''),
            'meta_description' => $seo['meta_description'] ?? '',
            'meta_keywords' => $seo['meta_keywords'] ?? '',
        ];
        $filteredData['seo_settings'] = json_encode($seo_settings);

        // Add tracking data
        $filteredData['created_by'] = Auth::id();
        $filteredData['updated_by'] = Auth::id();
        $filteredData['created_at'] = now();
        $filteredData['updated_at'] = now();

        $entryId = DB::table($this->table_name)->insertGetId($filteredData);

        // Handle categories and tags for collections
        if ($this->isCollection() && $entryId) {
            $this->syncEntryCategories($entryId, $categoryIds);
            $this->syncEntryTags($entryId, $tagIds);
        }

        return $entryId;
    }

    /**
     * Update an entry for this content type.
     */
    public function updateEntry($id, array $data)
    {
        if (!Schema::hasTable($this->table_name)) {
            return false;
        }

        // Extract category and tag IDs before updating the entry
        $categoryIds = $data['category_ids'] ?? null;
        $tagIds = $data['tag_ids'] ?? null;
        unset($data['category_ids'], $data['tag_ids']);

        // Get the actual field names from content_type_fields
        $fieldNames = $this->contentTypeFields()->pluck('api_id')->toArray();
        
        // System fields that should always be included
        $systemFields = ['status', 'seo_settings', 'published_at', 'published_by', 'updated_by', 'updated_at', 'slug', 'featured_image'];
        
        // Filter data to only include defined fields and system fields
        $filteredData = [];
        foreach ($data as $key => $value) {
            if (in_array($key, $fieldNames) || in_array($key, $systemFields)) {
                $filteredData[$key] = $value;
            }
        }

        // Ensure seo_settings is a JSON string with only meta_title, meta_description, meta_keywords
        $seo = isset($filteredData['seo_settings']) && is_array($filteredData['seo_settings']) ? $filteredData['seo_settings'] : [];
        $seo_settings = [
            'meta_title' => $seo['meta_title'] ?? ($filteredData['title'] ?? ''),
            'meta_description' => $seo['meta_description'] ?? '',
            'meta_keywords' => $seo['meta_keywords'] ?? '',
        ];
        $filteredData['seo_settings'] = json_encode($seo_settings);

        // Add tracking data
        $filteredData['updated_by'] = Auth::id();
        $filteredData['updated_at'] = now();

        $updated = DB::table($this->table_name)->where('id', $id)->update($filteredData);

        // Handle categories and tags for collections
        if ($this->isCollection() && $updated) {
            if ($categoryIds !== null) {
                $this->syncEntryCategories($id, $categoryIds);
            }
            if ($tagIds !== null) {
                $this->syncEntryTags($id, $tagIds);
            }
        }

        return $updated;
    }

    /**
     * Delete an entry for this content type.
     */
    public function deleteEntry($id)
    {
        if (!Schema::hasTable($this->table_name)) {
            return false;
        }

        return DB::table($this->table_name)->where('id', $id)->delete();
    }

    /**
     * Force delete an entry for this content type.
     */
    public function forceDeleteEntry($id)
    {
        if (!Schema::hasTable($this->table_name)) {
            return false;
        }

        return DB::table($this->table_name)->where('id', $id)->delete();
    }

    /**
     * Restore a soft-deleted entry for this content type.
     */
    public function restoreEntry($id)
    {
        if (!Schema::hasTable($this->table_name)) {
            return false;
        }

        return DB::table($this->table_name)->where('id', $id)->update(['deleted_at' => null]);
    }

    /**
     * Get the query builder for entries.
     */
    public function getEntriesQuery()
    {
        if (!Schema::hasTable($this->table_name)) {
            return DB::table('dummy_table')->whereRaw('1 = 0'); // Return empty result set
        }

        return DB::table($this->table_name)
            ->leftJoin('users as created_users', $this->table_name . '.created_by', '=', 'created_users.id')
            ->leftJoin('users as updated_users', $this->table_name . '.updated_by', '=', 'updated_users.id')
            ->leftJoin('users as published_users', $this->table_name . '.published_by', '=', 'published_users.id')
            ->select([
                $this->table_name . '.*',
                'created_users.name as created_by_name',
                'updated_users.name as updated_by_name',
                'published_users.name as published_by_name',
            ]);
    }

    /**
     * Clear the route cache.
     */
    public function clearRouteCache(): void
    {
        Cache::forget('content_type_routes');
    }

    /**
     * Generate a unique slug for an entry.
     */
    public function generateSlug(string $title, int $excludeId = null): string
    {
        $baseSlug = Str::slug($title);
        $slug = $baseSlug;
        $counter = 1;

        while ($this->slugExists($slug, $excludeId)) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }

        return $slug;
    }

    /**
     * Check if a slug exists.
     */
    private function slugExists(string $slug, int $excludeId = null): bool
    {
        if (!Schema::hasTable($this->table_name)) {
            return false;
        }

        $query = DB::table($this->table_name)->where('slug', $slug);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->exists();
    }

    /**
     * Check if this content type supports categories.
     */
    public function supportsCategories(): bool
    {
        return $this->supports_categories && $this->isCollection();
    }

    /**
     * Check if this content type supports tags.
     */
    public function supportsTags(): bool
    {
        return $this->supports_tags && $this->isCollection();
    }

    /**
     * Get category settings for this content type.
     */
    public function getCategorySettings(): array
    {
        $defaults = [
            'allow_multiple' => true,
            'required' => false,
            'hierarchical' => true,
            'shared_categories' => false,
        ];

        $settings = $this->category_settings;
        
        // Handle case where settings might be stored as JSON string
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        
        // Ensure settings is an array
        if (!is_array($settings)) {
            $settings = [];
        }

        return array_merge($defaults, $settings);
    }

    /**
     * Get tag settings for this content type.
     */
    public function getTagSettings(): array
    {
        $defaults = [
            'allow_multiple' => true,
            'required' => false,
            'auto_create' => true,
            'shared_tags' => false,
        ];

        $settings = $this->tag_settings;
        
        // Handle case where settings might be stored as JSON string
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        
        // Ensure settings is an array
        if (!is_array($settings)) {
            $settings = [];
        }

        return array_merge($defaults, $settings);
    }

    /**
     * Get related content types for this content type.
     */
    public function getRelatedContentTypes(): array
    {
        return $this->related_content_types ?? [];
    }

    /**
     * Get filter settings for this content type.
     */
    public function getFilterSettings(): array
    {
        $defaults = [
            'enable_search' => true,
            'enable_filters' => true,
            'enable_sorting' => true,
            'default_sort' => 'created_at',
            'default_order' => 'desc',
            'per_page' => 10,
        ];

        $settings = $this->filter_settings;
        
        // Handle case where settings might be stored as JSON string
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        
        // Ensure settings is an array
        if (!is_array($settings)) {
            $settings = [];
        }

        return array_merge($defaults, $settings);
    }

    /**
     * Get collection settings for this content type.
     */
    public function getCollectionSettings(): array
    {
        $defaults = [
            'enable_pagination' => true,
            'enable_infinite_scroll' => false,
            'show_featured' => false,
            'featured_limit' => 3,
            'enable_related' => false,
            'related_limit' => 5,
        ];

        $settings = $this->collection_settings;
        
        // Handle case where settings might be stored as JSON string
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        
        // Ensure settings is an array
        if (!is_array($settings)) {
            $settings = [];
        }

        return array_merge($defaults, $settings);
    }

    /**
     * Get entries with relations (categories, tags, etc.).
     */
    public function getEntriesWithRelations($filters = [])
    {
        if (!Schema::hasTable($this->table_name)) {
            return collect();
        }

        $query = $this->getEntriesQuery();

        // Apply filters
        if (isset($filters['status'])) {
            $query->where($this->table_name . '.status', $filters['status']);
        }

        if (isset($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where($this->table_name . '.title', 'like', "%{$search}%")
                  ->orWhere($this->table_name . '.slug', 'like', "%{$search}%");
            });
        }

        if (isset($filters['category_id'])) {
            $query->join('content_categories', $this->table_name . '.id', '=', 'content_categories.categorizable_id')
                  ->where('content_categories.category_id', $filters['category_id'])
                  ->where('content_categories.categorizable_type', ContentManager::class);
        }

        if (isset($filters['tag_id'])) {
            $query->join('content_tags', $this->table_name . '.id', '=', 'content_tags.taggable_id')
                  ->where('content_tags.tag_id', $filters['tag_id'])
                  ->where('content_tags.taggable_type', ContentManager::class);
        }

        // Apply sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = $filters['sort_order'] ?? 'desc';
        $query->orderBy($this->table_name . '.' . $sortBy, $sortOrder);

        // Apply pagination
        $perPage = $filters['per_page'] ?? 10;
        $page = $filters['page'] ?? 1;

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Get related entries for a specific entry.
     */
    public function getRelatedEntries($entryId, $limit = 5)
    {
        if (!Schema::hasTable($this->table_name)) {
            return collect();
        }

        // Get the current entry's categories and tags
        $entryCategories = $this->getEntryCategories($entryId);
        $entryTags = $this->getEntryTags($entryId);

        $categoryIds = $entryCategories->pluck('id')->toArray();
        $tagIds = $entryTags->pluck('id')->toArray();

        if (empty($categoryIds) && empty($tagIds)) {
            return collect();
        }

        $query = $this->getEntriesQuery()
            ->where($this->table_name . '.id', '!=', $entryId)
            ->where($this->table_name . '.status', 'published');

        // Find entries with similar categories or tags
        if (!empty($categoryIds) || !empty($tagIds)) {
            $query->where(function ($q) use ($categoryIds, $tagIds) {
                if (!empty($categoryIds)) {
                    $q->orWhereExists(function ($subQuery) use ($categoryIds) {
                        $subQuery->select(DB::raw(1))
                                ->from('content_categories')
                                ->whereColumn('content_categories.categorizable_id', $this->table_name . '.id')
                                ->where('content_categories.categorizable_type', ContentManager::class)
                                ->whereIn('content_categories.category_id', $categoryIds);
                    });
                }

                if (!empty($tagIds)) {
                    $q->orWhereExists(function ($subQuery) use ($tagIds) {
                        $subQuery->select(DB::raw(1))
                                ->from('content_tags')
                                ->whereColumn('content_tags.taggable_id', $this->table_name . '.id')
                                ->where('content_tags.taggable_type', ContentManager::class)
                                ->whereIn('content_tags.tag_id', $tagIds);
                    });
                }
            });
        }

        return $query->limit($limit)->get();
    }

    /**
     * Get entries by category.
     */
    public function getEntriesByCategory($categoryId, $filters = [])
    {
        if (!Schema::hasTable($this->table_name)) {
            return collect();
        }

        $query = $this->getEntriesQuery()
            ->join('content_categories', $this->table_name . '.id', '=', 'content_categories.categorizable_id')
            ->where('content_categories.category_id', $categoryId)
            ->where('content_categories.categorizable_type', ContentManager::class);

        // Apply additional filters
        if (isset($filters['status'])) {
            $query->where($this->table_name . '.status', $filters['status']);
        }

        // Apply sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = $filters['sort_order'] ?? 'desc';
        $query->orderBy($this->table_name . '.' . $sortBy, $sortOrder);

        // Apply pagination
        $perPage = $filters['per_page'] ?? 10;
        $page = $filters['page'] ?? 1;

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Get entries by tag.
     */
    public function getEntriesByTag($tagId, $filters = [])
    {
        if (!Schema::hasTable($this->table_name)) {
            return collect();
        }

        $query = $this->getEntriesQuery()
            ->join('content_tags', $this->table_name . '.id', '=', 'content_tags.taggable_id')
            ->where('content_tags.tag_id', $tagId)
            ->where('content_tags.taggable_type', ContentManager::class);

        // Apply additional filters
        if (isset($filters['status'])) {
            $query->where($this->table_name . '.status', $filters['status']);
        }

        // Apply sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = $filters['sort_order'] ?? 'desc';
        $query->orderBy($this->table_name . '.' . $sortBy, $sortOrder);

        // Apply pagination
        $perPage = $filters['per_page'] ?? 10;
        $page = $filters['page'] ?? 1;

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Sync categories for an entry.
     */
    protected function syncEntryCategories($entryId, $categoryIds)
    {
        if (!$this->supportsCategories()) {
            return;
        }

        // Delete existing category relationships
        DB::table('content_categories')
            ->where('categorizable_id', $entryId)
            ->where('categorizable_type', ContentManager::class)
            ->where('content_type', $this->api_id)
            ->delete();

        // Insert new category relationships
        if (!empty($categoryIds)) {
            $categoryData = [];
            foreach ($categoryIds as $categoryId) {
                $categoryData[] = [
                    'category_id' => $categoryId,
                    'categorizable_type' => ContentManager::class,
                    'categorizable_id' => $entryId,
                    'content_type' => $this->api_id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
            DB::table('content_categories')->insert($categoryData);
        }
    }

    /**
     * Sync tags for an entry.
     */
    protected function syncEntryTags($entryId, $tagIds)
    {
        if (!$this->supportsTags()) {
            return;
        }

        // Delete existing tag relationships
        DB::table('content_tags')
            ->where('taggable_id', $entryId)
            ->where('taggable_type', ContentManager::class)
            ->where('content_type', $this->api_id)
            ->delete();

        // Insert new tag relationships
        if (!empty($tagIds)) {
            $tagData = [];
            foreach ($tagIds as $tagId) {
                $tagData[] = [
                    'tag_id' => $tagId,
                    'taggable_type' => ContentManager::class,
                    'taggable_id' => $entryId,
                    'content_type' => $this->api_id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
            DB::table('content_tags')->insert($tagData);
        }
    }

    /**
     * Get categories for an entry.
     */
    public function getEntryCategories($entryId)
    {
        if (!$this->supportsCategories()) {
            return collect();
        }

        return DB::table('categories')
            ->join('content_categories', 'categories.id', '=', 'content_categories.category_id')
            ->where('content_categories.categorizable_id', $entryId)
            ->where('content_categories.categorizable_type', ContentManager::class)
            ->where('content_categories.content_type', $this->api_id)
            ->select('categories.*')
            ->get();
    }

    /**
     * Get tags for an entry.
     */
    public function getEntryTags($entryId)
    {
        if (!$this->supportsTags()) {
            return collect();
        }

        return DB::table('tags')
            ->join('content_tags', 'tags.id', '=', 'content_tags.tag_id')
            ->where('content_tags.taggable_id', $entryId)
            ->where('content_tags.taggable_type', ContentManager::class)
            ->where('content_tags.content_type', $this->api_id)
            ->select('tags.*')
            ->get();
    }

    /**
     * Update field orders for this content type.
     */
    public function updateFieldOrders(array $fields): void
    {
        // First, delete all existing fields
        $this->contentTypeFields()->delete();
        
        // Then create all fields with the correct order
        foreach ($fields as $index => $fieldData) {
            $order = isset($fieldData['order']) ? (int)$fieldData['order'] : $index;
            
            ContentTypeField::create([
                'content_type_id' => $this->id,
                'name' => $fieldData['name'],
                'api_id' => $fieldData['api_id'],
                'type' => $fieldData['type'],
                'options' => $fieldData['options'] ?? [],
                'validations' => $fieldData['validations'] ?? [],
                'order' => $order,
                'is_required' => $fieldData['is_required'] ?? false,
                'is_unique' => $fieldData['is_unique'] ?? false,
                'is_translatable' => $fieldData['is_translatable'] ?? false,
            ]);
        }
    }
}
