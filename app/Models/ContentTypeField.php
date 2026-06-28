<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use OwenIt\Auditing\Contracts\Auditable;

class ContentTypeField extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'content_type_id',
        'name',
        'api_id',
        'type',
        'options',
        'validations',
        'order',
        'is_required',
        'is_unique',
        'is_translatable',
        'is_default',
    ];

    protected $casts = [
        'options' => 'array',
        'validations' => 'array',
        'is_required' => 'boolean',
        'is_unique' => 'boolean',
        'is_translatable' => 'boolean',
        'is_default' => 'boolean',
    ];

    /**
     * Get the content type that owns this field.
     */
    public function contentType(): BelongsTo
    {
        return $this->belongsTo(ContentType::class);
    }

    /**
     * Get the available field types.
     */
    public static function getAvailableTypes(): array
    {
        return [
            'text' => [
                'label' => 'Text',
                'description' => 'Short text input',
                'category' => 'Basic',
                'options' => ['max_length', 'min_length', 'placeholder', 'default'],
            ],
            'textarea' => [
                'label' => 'Textarea',
                'description' => 'Multi-line text input',
                'category' => 'Basic',
                'options' => ['max_length', 'min_length', 'rows', 'placeholder', 'default'],
            ],
            'richtext' => [
                'label' => 'Rich Text',
                'description' => 'WYSIWYG editor',
                'category' => 'Advanced',
                'options' => ['toolbar_options'],
            ],
            'markdown' => [
                'label' => 'Markdown',
                'description' => 'Markdown editor',
                'category' => 'Advanced',
                'options' => ['preview'],
            ],
            'number' => [
                'label' => 'Number',
                'description' => 'Integer number',
                'category' => 'Basic',
                'options' => ['min', 'max', 'step', 'default'],
            ],
            'decimal' => [
                'label' => 'Decimal',
                'description' => 'Decimal number',
                'category' => 'Basic',
                'options' => ['min', 'max', 'step', 'precision', 'scale', 'default'],
            ],
            'boolean' => [
                'label' => 'Boolean',
                'description' => 'True/False checkbox',
                'category' => 'Basic',
                'options' => ['default'],
            ],
            'date' => [
                'label' => 'Date',
                'description' => 'Date picker',
                'category' => 'Date & Time',
                'options' => ['format', 'min_date', 'max_date', 'default'],
            ],
            'datetime' => [
                'label' => 'Date Time',
                'description' => 'Date and time picker',
                'category' => 'Date & Time',
                'options' => ['format', 'min_date', 'max_date', 'default'],
            ],
            'time' => [
                'label' => 'Time',
                'description' => 'Time picker',
                'category' => 'Date & Time',
                'options' => ['format', 'default'],
            ],
            'email' => [
                'label' => 'Email',
                'description' => 'Email input with validation',
                'category' => 'Advanced',
                'options' => ['placeholder', 'default'],
            ],
            'url' => [
                'label' => 'URL',
                'description' => 'URL input with validation',
                'category' => 'Advanced',
                'options' => ['placeholder', 'default'],
            ],
            'slug' => [
                'label' => 'Slug',
                'description' => 'URL-friendly slug (auto-generated)',
                'category' => 'Advanced',
                'options' => ['from_field', 'separator'],
            ],
            'json' => [
                'label' => 'JSON',
                'description' => 'JSON data',
                'category' => 'Advanced',
                'options' => ['schema'],
            ],
            'media' => [
                'label' => 'Media',
                'description' => 'File/Image upload',
                'category' => 'Media',
                'options' => ['allowed_types', 'max_size', 'multiple'],
            ],
            'relation' => [
                'label' => 'Relation',
                'description' => 'Relationship to another content type',
                'category' => 'Relation',
                'options' => ['target_content_type', 'display_field', 'multiple'],
            ],
            'enumeration' => [
                'label' => 'Enumeration',
                'description' => 'Select from predefined values',
                'category' => 'Basic',
                'options' => ['values', 'multiple', 'default'],
            ],
        ];
    }

    /**
     * Get field type information.
     */
    public function getTypeInfo(): array
    {
        $types = self::getAvailableTypes();

        return $types[$this->type] ?? [];
    }

    /**
     * Get validation rules for this field.
     */
    public function getValidationRules(): array
    {
        $rules = [];

        if ($this->is_required) {
            $rules[] = 'required';
        } else {
            $rules[] = 'nullable';
        }

        switch ($this->type) {
            case 'text':
            case 'textarea':
                $rules[] = 'string';
                if (isset($this->options['max_length'])) {
                    $rules[] = 'max:'.$this->options['max_length'];
                }
                if (isset($this->options['min_length'])) {
                    $rules[] = 'min:'.$this->options['min_length'];
                }
                break;

            case 'richtext':
                $rules[] = 'string';
                break;

            case 'number':
                $rules[] = 'integer';
                if (isset($this->options['min'])) {
                    $rules[] = 'min:'.$this->options['min'];
                }
                if (isset($this->options['max'])) {
                    $rules[] = 'max:'.$this->options['max'];
                }
                break;

            case 'decimal':
                $rules[] = 'numeric';
                if (isset($this->options['min'])) {
                    $rules[] = 'min:'.$this->options['min'];
                }
                if (isset($this->options['max'])) {
                    $rules[] = 'max:'.$this->options['max'];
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
                if (isset($this->options['multiple']) && $this->options['multiple']) {
                    $rules[] = 'array';
                } else {
                    $rules[] = 'string';
                    $rules[] = 'max:2048';
                }
                break;

            case 'image':
                $rules[] = 'string';
                $rules[] = 'max:2048';
                break;

            case 'gallery':
                $rules[] = 'array';
                break;

            case 'enumeration':
                if (isset($this->options['values'])) {
                    $values = implode(',', $this->options['values']);
                    $rules[] = 'in:'.$values;
                }
                break;
        }

        // Add custom validations
        if (! empty($this->validations)) {
            if (is_string($this->validations)) {
                // If validations is a string, explode it by | to get individual rules
                $customRules = explode('|', $this->validations);
                $rules = array_merge($rules, $customRules);
            } elseif (is_array($this->validations)) {
                // If validations is an array, each element might be a pipe-separated string
                foreach ($this->validations as $validation) {
                    if (is_string($validation)) {
                        $customRules = explode('|', $validation);
                        $rules = array_merge($rules, $customRules);
                    } else {
                        $rules[] = $validation;
                    }
                }
            }
        }

        // Handle unique validation
        if ($this->is_unique && $this->contentType && ! empty($this->contentType->table_name)) {
            $rules[] = 'unique:'.$this->contentType->table_name.','.$this->api_id;
        }

        // Admin pickers send stored paths/URLs as strings, not multipart uploads — strip file-only rules
        // so `image` / `mimes` from field config do not break validation (Laravel `image` requires UploadedFile).
        if (in_array($this->type, ['image', 'media'], true)) {
            $rules = array_values(array_filter($rules, function ($rule) {
                if (! is_string($rule)) {
                    return true;
                }
                if ($rule === 'image' || $rule === 'file') {
                    return false;
                }
                if (str_starts_with($rule, 'mimes:') || str_starts_with($rule, 'dimensions:')) {
                    return false;
                }

                return true;
            }));
        }

        return $rules;
    }

    /**
     * Update the order of fields for a content type.
     */
    public static function updateFieldOrders(int $contentTypeId, array $fieldOrders): void
    {
        foreach ($fieldOrders as $apiId => $order) {
            self::where('content_type_id', $contentTypeId)
                ->where('api_id', $apiId)
                ->update(['order' => $order]);
        }
    }

    /**
     * Reorder fields for a content type based on the provided field array.
     */
    public static function reorderFields(int $contentTypeId, array $fields): void
    {
        // Create a map of api_id to order
        $orderMap = [];
        foreach ($fields as $index => $field) {
            $apiId = $field['api_id'];
            $order = isset($field['order']) ? (int) $field['order'] : $index;
            $orderMap[$apiId] = $order;
        }

        // Update the order for each field
        self::updateFieldOrders($contentTypeId, $orderMap);
    }
}
