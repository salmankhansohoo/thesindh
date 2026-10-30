<?php

namespace App\Models;

use App\Enums\LanguageDisplayMode;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use OwenIt\Auditing\Contracts\Auditable;

class Language extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'native_name',
        'code',
        'locale',
        'flag_emoji',
        'flag_icon',
        'is_rtl',
        'is_active',
        'is_admin_active',
        'is_frontend_active',
        'is_default',
        'is_admin_default',
        'is_frontend_default',
        'body_font_id',
        'heading_font_id',
        'ui_font_id',
        'sort_order',
        'meta',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'is_rtl' => 'boolean',
        'is_active' => 'boolean',
        'is_admin_active' => 'boolean',
        'is_frontend_active' => 'boolean',
        'is_default' => 'boolean',
        'is_admin_default' => 'boolean',
        'is_frontend_default' => 'boolean',
        'sort_order' => 'integer',
        'meta' => 'array',
    ];

    /**
     * The "booted" method of the model.
     */
    protected static function booted(): void
    {
        // Font assignments feed the versioned public font stylesheet.
        static::saved(fn () => \Illuminate\Support\Facades\Cache::forget('font_stylesheet_version'));
        static::deleted(fn () => \Illuminate\Support\Facades\Cache::forget('font_stylesheet_version'));

        static::addGlobalScope('ordered', function (Builder $builder) {
            $builder->orderBy('sort_order', 'asc')
                   ->orderBy('name', 'asc');
        });

        // Ensure only one default language at a time for each context
        static::saving(function (Language $language) {
            if ($language->is_default) {
                static::where('id', '!=', $language->id)
                     ->where('is_default', true)
                     ->update(['is_default' => false]);
            }

            if ($language->is_admin_default) {
                static::where('id', '!=', $language->id)
                     ->where('is_admin_default', true)
                     ->update(['is_admin_default' => false]);
            }

            if ($language->is_frontend_default) {
                static::where('id', '!=', $language->id)
                     ->where('is_frontend_default', true)
                     ->update(['is_frontend_default' => false]);
            }
        });
    }

    // Relationships

    /** Font for running text on the public site (falls back to the script's default). */
    public function bodyFont(): BelongsTo
    {
        return $this->belongsTo(Font::class, 'body_font_id');
    }

    /** Font for headings (falls back to the body font). */
    public function headingFont(): BelongsTo
    {
        return $this->belongsTo(Font::class, 'heading_font_id');
    }

    /** Font for links, buttons and navigation (falls back to the body font). */
    public function uiFont(): BelongsTo
    {
        return $this->belongsTo(Font::class, 'ui_font_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function translatableContents(): HasMany
    {
        return $this->hasMany(TranslatableContent::class);
    }

    // Scopes
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeAdminActive(Builder $query): Builder
    {
        return $query->where('is_admin_active', true);
    }

    public function scopeFrontendActive(Builder $query): Builder
    {
        return $query->where('is_frontend_active', true);
    }

    public function scopeDefault(Builder $query): Builder
    {
        return $query->where('is_default', true);
    }

    public function scopeAdminDefault(Builder $query): Builder
    {
        return $query->where('is_admin_default', true);
    }

    public function scopeFrontendDefault(Builder $query): Builder
    {
        return $query->where('is_frontend_default', true);
    }

    public function scopeRtl(Builder $query): Builder
    {
        return $query->where('is_rtl', true);
    }

    public function scopeLtr(Builder $query): Builder
    {
        return $query->where('is_rtl', false);
    }

    // Helper methods
    public function getDisplayName(LanguageDisplayMode $mode = LanguageDisplayMode::FLAG_TITLE): string
    {
        $parts = [];

        if ($mode->includesFlag() && $this->flag_emoji) {
            $parts[] = $this->flag_emoji;
        }

        if ($mode->includesCode()) {
            $parts[] = strtoupper($this->code);
        }

        if ($mode->includesTitle()) {
            $parts[] = $this->native_name ?: $this->name;
        }

        return implode(' ', $parts);
    }

    public function getDirection(): string
    {
        return $this->is_rtl ? 'rtl' : 'ltr';
    }

    public function getCssClass(): string
    {
        $classes = ['language', "lang-{$this->code}"];

        if ($this->is_rtl) {
            $classes[] = 'rtl';
        }

        if ($this->is_default) {
            $classes[] = 'default';
        }

        return implode(' ', $classes);
    }

    /**
     * Get the flag display (emoji or icon)
     */
    public function getFlagDisplay(): ?string
    {
        return $this->flag_emoji ?: $this->flag_icon;
    }

    /**
     * Get all translations for a specific model and field
     */
    public function getTranslationsFor(string $model, int $modelId, string $field): HasMany
    {
        return $this->translatableContents()
                   ->where('translatable_type', $model)
                   ->where('translatable_id', $modelId)
                   ->where('field_name', $field);
    }

    /**
     * Check if this language has translations for a specific content
     */
    public function hasTranslationFor(string $model, int $modelId, string $field): bool
    {
        return $this->getTranslationsFor($model, $modelId, $field)->exists();
    }
}
