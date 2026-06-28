<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class TranslatableContent extends Model
{
    use HasFactory;

    protected $fillable = [
        'translatable_type',
        'translatable_id',
        'language_id',
        'field_name',
        'field_value',
        'is_ai_translated',
        'ai_provider',
        'ai_model',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'is_ai_translated' => 'boolean',
    ];

    // Relationships
    public function translatable(): MorphTo
    {
        return $this->morphTo();
    }

    public function language(): BelongsTo
    {
        return $this->belongsTo(Language::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    // Scopes
    public function scopeForModel($query, $model)
    {
        if (is_object($model)) {
            return $query->where('translatable_type', get_class($model))
                        ->where('translatable_id', $model->id);
        }

        return $query->where('translatable_type', $model);
    }

    public function scopeForLanguage($query, $languageId)
    {
        return $query->where('language_id', $languageId);
    }

    public function scopeForField($query, $fieldName)
    {
        return $query->where('field_name', $fieldName);
    }

    /**
     * Get translation value for a specific model, language, and field
     */
    public static function getTranslation($model, $languageId, $fieldName): ?string
    {
        $modelType = is_object($model) ? get_class($model) : $model;
        $modelId = is_object($model) ? $model->id : null;

        if (!$modelId) {
            return null;
        }

        $translation = static::where('translatable_type', $modelType)
                           ->where('translatable_id', $modelId)
                           ->where('language_id', $languageId)
                           ->where('field_name', $fieldName)
                           ->first();

        return $translation?->field_value;
    }

    /**
     * Set translation value for a specific model, language, and field
     */
    public static function setTranslation($model, $languageId, $fieldName, $value, $userId = null): self
    {
        $modelType = is_object($model) ? get_class($model) : $model;
        $modelId = is_object($model) ? $model->id : $model;

        return static::updateOrCreate(
            [
                'translatable_type' => $modelType,
                'translatable_id' => $modelId,
                'language_id' => $languageId,
                'field_name' => $fieldName,
            ],
            [
                'field_value' => $value,
                'updated_by' => $userId,
                'created_by' => $userId,
            ]
        );
    }
}
