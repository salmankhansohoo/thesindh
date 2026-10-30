<?php

namespace App\Models;

use App\Enums\FontFormat;
use App\Enums\FontType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use OwenIt\Auditing\Contracts\Auditable;

class Font extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'display_name',
        'family_name',
        'type',
        'file_path',
        'url',
        'font_files',
        'font_variants',
        'auto_convert_to_webfont',
        'conversion_options',
        'converted_files',
        'last_converted_at',
        'conversion_status',
        'conversion_started_at',
        'conversion_completed_at',
        'conversion_error',
        'css_properties',
        'description',
        'is_active',
        'is_rtl',
        'language',
        'text_direction',
        'sort_order',
        'preview_text',
        'sample_text_rtl',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'font_files' => 'array',
        'font_variants' => 'array',
        'conversion_options' => 'array',
        'converted_files' => 'array',
        'css_properties' => 'array',
        'is_active' => 'boolean',
        'is_rtl' => 'boolean',
        'sort_order' => 'integer',
        'auto_convert_to_webfont' => 'boolean',
        'last_converted_at' => 'datetime',
        'conversion_started_at' => 'datetime',
        'conversion_completed_at' => 'datetime',
    ];

    // Relationships
    protected static function booted(): void
    {
        // The public font stylesheet is versioned from fonts and languages; refresh it on change.
        $refresh = fn () => \Illuminate\Support\Facades\Cache::forget('font_stylesheet_version');
        static::saved($refresh);
        static::deleted($refresh);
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
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrderedBySort($query)
    {
        return $query->orderBy('sort_order')->orderBy('display_name');
    }

    public function scopeByType($query, $type)
    {
        return $query->where('type', $type);
    }

    // Helper methods
    public function getFontUrl()
    {
        if ($this->type === 'web_font') {
            return $this->url;
        }

        if ($this->type === 'local' && $this->file_path) {
            return asset('fonts/' . basename($this->file_path));
        }

        if ($this->type === 'uploaded' && $this->file_path) {
            return asset('storage/' . $this->file_path);
        }

        return null;
    }

    /**
     * Absolute path of the font's source file on disk, or null for fonts without one.
     * Local rows store the path either as "fonts/X.ttf" or as a bare "X.ttf".
     */
    public function sourceFilePath(): ?string
    {
        if (! $this->file_path) {
            return null;
        }

        if ($this->type === 'local') {
            $direct = public_path($this->file_path);

            return is_file($direct) ? $direct : public_path('fonts/' . ltrim($this->file_path, '/'));
        }

        return $this->type === 'uploaded' ? storage_path('app/public/' . $this->file_path) : null;
    }

    public function generateCssRule()
    {
        $css = "@font-face {\n";
        $css .= "  font-family: '".str_replace(["'", '\\'], '', $this->family_name)."';\n";
        // Show text immediately in the fallback face while the font file downloads.
        $css .= "  font-display: swap;\n";

        if ($this->getFontUrl()) {
            $origExt = strtolower(pathinfo($this->file_path ?? '', PATHINFO_EXTENSION));
            $format = $origExt === 'ttf' ? 'truetype' : ($origExt === 'otf' ? 'opentype' : null);
            $src = $format
                ? "url('{$this->getFontUrl()}') format('{$format}')"
                : "url('{$this->getFontUrl()}')";
            $css .= "  src: {$src};\n";
        }

        if ($this->css_properties) {
            $properties = is_string($this->css_properties)
                ? json_decode($this->css_properties, true)
                : $this->css_properties;

            if (is_array($properties)) {
                foreach ($properties as $property => $value) {
                    // Skip font-family as it's already set in the @font-face declaration
                    if ($property !== 'font-family') {
                        $css .= "  {$property}: {$value};\n";
                    }
                }
            }
        }

        $css .= "}\n";

        return $css;
    }

    public static function getActiveFonts()
    {
        return self::active()->orderedBySort()->get();
    }

    public static function getSystemFonts()
    {
        return [
            'Arial' => 'Arial, sans-serif',
            'Helvetica' => 'Helvetica, sans-serif',
            'Times New Roman' => '"Times New Roman", serif',
            'Georgia' => 'Georgia, serif',
            'Verdana' => 'Verdana, sans-serif',
            'Courier New' => '"Courier New", monospace',
            'Trebuchet MS' => '"Trebuchet MS", sans-serif',
            'Palatino' => 'Palatino, serif',
            'Garamond' => 'Garamond, serif',
            'Bookman' => 'Bookman, serif',
        ];
    }

    /**
     * Check if font has been converted to web fonts
     */
    public function hasWebFontVariants(): bool
    {
        return !empty($this->converted_files);
    }

    /**
     * Get web font variants with proper URLs
     */
    public function getWebFontVariants(): array
    {
        if (!$this->converted_files) {
            return [];
        }

        $variants = [];
        foreach ($this->converted_files as $format => $data) {
            $variants[$format] = [
                'url' => asset('storage/' . $data['relative_path']),
                'size' => $data['size'] ?? 0,
                'path' => $data['path'] ?? '',
            ];
        }

        return $variants;
    }

    /**
     * Generate enhanced CSS rule with web font variants
     */
    public function generateEnhancedCssRule(): string
    {
        if (!$this->hasWebFontVariants() || $this->type === 'web_font') {
            return $this->generateCssRule();
        }

        $css = "@font-face {\n";
        $css .= "  font-family: '".str_replace(["'", '\\'], '', $this->family_name)."';\n";
        // Show text immediately in the fallback face while the font file downloads.
        $css .= "  font-display: swap;\n";

        // Build src declarations for different formats
        $srcDeclarations = [];
        $variants = $this->getWebFontVariants();

        if (isset($variants['eot'])) {
            $css .= "  src: url('{$variants['eot']['url']}');\n";
        }

        if (isset($variants['woff2'])) {
            $srcDeclarations[] = "url('{$variants['woff2']['url']}') format('woff2')";
        }

        if (isset($variants['woff'])) {
            $srcDeclarations[] = "url('{$variants['woff']['url']}') format('woff')";
        }

        // Always include the original TTF/OTF as a fallback so the font renders
        // even on older browsers or if web-font variants fail to load.
        if ($this->getFontUrl()) {
            $origExt = strtolower(pathinfo($this->file_path ?? '', PATHINFO_EXTENSION));
            $format = $origExt === 'ttf' ? 'truetype' : ($origExt === 'otf' ? 'opentype' : null);
            $srcDeclarations[] = $format
                ? "url('{$this->getFontUrl()}') format('{$format}')"
                : "url('{$this->getFontUrl()}')";
        } elseif (empty($srcDeclarations)) {
            // absolute last resort
        }

        if (!empty($srcDeclarations)) {
            $css .= "  src: " . implode(",\n       ", $srcDeclarations) . ";\n";
        }

        // Add CSS properties
        if ($this->css_properties) {
            $properties = is_string($this->css_properties)
                ? json_decode($this->css_properties, true)
                : $this->css_properties;

            if (is_array($properties)) {
                foreach ($properties as $property => $value) {
                    // Skip font-family as it's already set
                    if ($property !== 'font-family') {
                        $css .= "  {$property}: {$value};\n";
                    }
                }
            }
        }

        $css .= "}\n";
        return $css;
    }

    /**
     * Check if font needs conversion
     */
    public function needsConversion(): bool
    {
        return $this->auto_convert_to_webfont &&
               in_array($this->type, ['uploaded', 'local']) &&
               empty($this->converted_files);
    }

    /**
     * Get appropriate preview text based on RTL support
     */
    public function getPreviewText(): string
    {
        if ($this->is_rtl && !empty($this->sample_text_rtl)) {
            return $this->sample_text_rtl;
        }

        return $this->preview_text ?: 'The quick brown fox jumps over the lazy dog';
    }

    /**
     * Get CSS direction property
     */
    public function getCssDirection(): string
    {
        return $this->text_direction === 'auto'
            ? ($this->is_rtl ? 'rtl' : 'ltr')
            : $this->text_direction;
    }

    /**
     * Get default Sindhi sample text
     */
    public static function getDefaultSindhiText(): string
    {
        return 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي';
    }

    /**
     * Check if font supports RTL
     */
    public function supportsRtl(): bool
    {
        return $this->is_rtl;
    }

}
