<?php

namespace App\Services;

use App\Enums\FontFormat;
use App\Models\Font;
use App\Models\GlobalSetting;
use App\Models\Language;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class FontService
{
    public function getAllAvailableFonts()
    {
        return Cache::remember('all_fonts', 3600, function () {
            $fonts = [];

            // System fonts
            $fonts['system'] = Font::getSystemFonts();

            // Custom fonts from database
            $customFonts = Font::active()->orderedBySort()->get();
            $fonts['custom'] = $customFonts->map(function ($font) {
                return [
                    'id' => $font->id,
                    'name' => $font->name,
                    'display_name' => $font->display_name,
                    'family_name' => $font->family_name,
                    'type' => $font->type,
                    'url' => $font->getFontUrl(),
                    'css_rule' => $font->generateCssRule(),
                    'language' => $font->language,
                    'text_direction' => $font->text_direction,
                    'is_active' => $font->is_active,
                    'preview_text' => $font->preview_text ?: 'The quick brown fox jumps over the lazy dog',
                    'sample_text_rtl' => $font->sample_text_rtl ?: 'The quick brown fox jumps over the lazy dog',
                    'sort_order' => $font->sort_order,
                ];
            });

            return $fonts;
        });
    }

    public function getActiveFontsList()
    {
        $allFonts = $this->getAllAvailableFonts();
        $fontsList = [];

        // Add system fonts
        foreach ($allFonts['system'] as $name => $css) {
            $fontsList[] = [
                'name' => $name,
                'display_name' => $name,
                'family_name' => $css,
                'type' => 'system',
                'css_rule' => null,
            ];
        }

        // Add custom fonts
        foreach ($allFonts['custom'] as $font) {
            $fontsList[] = $font;
        }

        return $fontsList;
    }

    public function generateFontCss()
    {
        $fonts = Font::active()->get();
        $css = "/* Auto-generated Custom Fonts CSS */\n\n";

        foreach ($fonts as $font) {
            // Use enhanced CSS rule if font has web font variants, otherwise fallback to standard
            $css .= $font->hasWebFontVariants() ? $font->generateEnhancedCssRule() : $font->generateCssRule();
            $css .= "\n";

            // Add RTL support if font supports it
            if ($font->supportsRtl()) {
                $css .= "/* RTL Support for {$font->family_name} */\n";
                $css .= ".rtl, [dir=\"rtl\"] {\n";
                $css .= "  font-family: '{$font->family_name}', sans-serif;\n";
                $css .= "  direction: rtl;\n";
                $css .= "  text-align: right;\n";
                $css .= "}\n\n";

                // Add language-specific class
                if ($font->language) {
                    $css .= ".lang-{$font->language} {\n";
                    $css .= "  font-family: '{$font->family_name}', sans-serif;\n";
                    $css .= "  direction: {$font->getCssDirection()};\n";
                    $css .= "}\n\n";
                }
            }
        }

        // Add language-specific font CSS
        $css .= $this->generateLanguageFontCss();

        return $css;
    }

    public function getDefaultFont()
    {
        return GlobalSetting::getSetting('default_font_family', 'Arial, sans-serif');
    }

    public function setDefaultFont($fontFamily)
    {
        GlobalSetting::setSetting('default_font_family', $fontFamily);
        $this->clearFontCache();
    }

    public function getBodyFont()
    {
        return GlobalSetting::getSetting('body_font_family', $this->getDefaultFont());
    }

    public function setBodyFont($fontFamily)
    {
        GlobalSetting::setSetting('body_font_family', $fontFamily);
        $this->clearFontCache();
    }

    public function getHeadingFont()
    {
        return GlobalSetting::getSetting('heading_font_family', $this->getDefaultFont());
    }

    public function setHeadingFont($fontFamily)
    {
        GlobalSetting::setSetting('heading_font_family', $fontFamily);
        $this->clearFontCache();
    }

    public function getFontSettings()
    {
        return [
            'default_font_family' => $this->getDefaultFont(),
            'body_font_family' => $this->getBodyFont(),
            'heading_font_family' => $this->getHeadingFont(),
            'load_custom_fonts' => GlobalSetting::getSetting('load_custom_fonts', true),
            'font_display_strategy' => GlobalSetting::getSetting('font_display_strategy', 'swap'),
        ];
    }

    public function updateFontSettings(array $settings)
    {
        foreach ($settings as $key => $value) {
            GlobalSetting::setSetting($key, $value);
        }
        $this->clearFontCache();
    }

    public function clearFontCache()
    {
        Cache::forget('all_fonts');
        Cache::forget('font_css');
    }

    public function scanAndImportLocalFonts()
    {
        $fontDirectory = public_path('fonts');
        $supportedExtensions = FontFormat::allFormats();
        $importedCount = 0;

        if (! File::isDirectory($fontDirectory)) {
            return 0;
        }

        $files = File::files($fontDirectory);
        $existingFonts = Font::where('type', 'local')->pluck('file_path')->toArray();

        foreach ($files as $file) {
            $extension = strtolower($file->getExtension());
            if (in_array($extension, $supportedExtensions)) {
                $filename = $file->getFilename();

                if (! in_array($filename, $existingFonts)) {
                    $fontName = pathinfo($filename, PATHINFO_FILENAME);
                    $fontName = str_replace(['-', '_'], ' ', $fontName);

                    Font::create([
                        'name' => Str::slug($fontName),
                        'display_name' => $fontName,
                        'family_name' => $fontName,
                        'type' => 'local',
                        'file_path' => $filename,
                        'is_active' => true,
                        'sort_order' => 0,
                        'preview_text' => 'The quick brown fox jumps over the lazy dog',
                        'created_by' => auth()->id(),
                    ]);

                    $importedCount++;
                }
            }
        }

        $this->clearFontCache();

        return $importedCount;
    }

    /**
     * Get language-specific font family
     */
    public function getLanguageFontFamily($languageCode, $type = 'default')
    {
        $language = Language::where('code', $languageCode)->first();

        if (! $language) {
            return $this->getDefaultFont();
        }

        switch ($type) {
            case 'body':
                return $language->frontend_body_font_family ?:
                       $language->frontend_font_family ?:
                       $this->getBodyFont();
            case 'heading':
                return $language->frontend_heading_font_family ?:
                       $language->frontend_font_family ?:
                       $this->getHeadingFont();
            default:
                return $language->frontend_font_family ?: $this->getDefaultFont();
        }
    }

    /**
     * Generate CSS for language-specific fonts
     */
    public function generateLanguageFontCss()
    {
        $languages = Language::where('is_frontend_active', true)->get();
        $css = "/* Language-specific Font CSS */\n\n";

        foreach ($languages as $language) {
            $generalFont = $language->frontend_font_family;
            $bodyFont    = $language->frontend_body_font_family ?: $generalFont;
            $headingFont = $language->frontend_heading_font_family ?: $generalFont;
            $linksFont   = $language->frontend_links_font_family ?: $generalFont;

            if (!$generalFont && !$bodyFont && !$headingFont) {
                continue;
            }

            $css .= "/* {$language->name} ({$language->code}) */\n";

            // Scope all three CSS variables to the language class — works without JS
            $css .= ".lang-{$language->code} {\n";
            if ($generalFont) {
                $css .= "  --frontend-font-family: '{$generalFont}', sans-serif;\n";
            }
            if ($bodyFont) {
                $css .= "  --frontend-body-font-family: '{$bodyFont}', sans-serif;\n";
            }
            if ($headingFont) {
                $css .= "  --frontend-heading-font-family: '{$headingFont}', sans-serif;\n";
            }
            // Links uses its own font if set, otherwise falls back to general font via the default in frontend-fonts.css
            if ($linksFont) {
                $css .= "  --frontend-links-font-family: '{$linksFont}', sans-serif;\n";
            }
            if ($bodyFont) {
                $css .= "  font-family: '{$bodyFont}', sans-serif;\n";
            }
            if ($language->is_rtl) {
                $css .= "  direction: rtl;\n";
                $css .= "  text-align: right;\n";
            }
            $css .= "}\n\n";

            // Apply body font to all child elements
            if ($bodyFont) {
                $css .= ".lang-{$language->code} * {\n";
                $css .= "  font-family: '{$bodyFont}', sans-serif;\n";
                $css .= "}\n\n";
            }

            // Heading font — higher specificity overrides the wildcard rule above
            if ($headingFont) {
                $css .= ".lang-{$language->code} h1,\n";
                $css .= ".lang-{$language->code} h2,\n";
                $css .= ".lang-{$language->code} h3,\n";
                $css .= ".lang-{$language->code} h4,\n";
                $css .= ".lang-{$language->code} h5,\n";
                $css .= ".lang-{$language->code} h6,\n";
                $css .= ".lang-{$language->code} .heading {\n";
                $css .= "  font-family: '{$headingFont}', sans-serif;\n";
                $css .= "}\n\n";
            }
        }

        return $css;
    }

    /**
     * Get font settings for a specific language
     */
    public function getLanguageFontSettings($languageCode)
    {
        $language = Language::where('code', $languageCode)->first();

        return [
            'default_font_family' => $language?->frontend_font_family ?: $this->getDefaultFont(),
            'body_font_family' => $language?->frontend_body_font_family ?: $this->getBodyFont(),
            'heading_font_family' => $language?->frontend_heading_font_family ?: $this->getHeadingFont(),
        ];
    }
}
