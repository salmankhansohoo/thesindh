<?php

namespace App\Services;

use App\Models\Language;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class TranslationService
{
    protected ?Language $currentLanguage = null;
    protected array $translations = [];
    protected array $fallbackTranslations = [];

    public function __construct()
    {
        $this->loadCurrentLanguage();
        $this->loadTranslations();
    }

    /**
     * Load the current language from session, request, or default
     */
    protected function loadCurrentLanguage(): void
    {
        $langCode = null;
        
        // Only try to get from request in web context
        if (app()->runningInConsole() === false && request()) {
            $langCode = request()->get('lang');
        }
        
        if (!$langCode && function_exists('session')) {
            // Try to get from session
            try {
                $langCode = session('locale');
            } catch (\Exception $e) {
                // Session might not be available in CLI context
            }
        }
        
        if (!$langCode) {
            // Get default language
            $langCode = App::getLocale();
        }

        $this->currentLanguage = Cache::remember(
            "language.{$langCode}",
            3600,
            fn() => Language::where('code', $langCode)
                ->where('is_active', true)
                ->first() ?? Language::where('is_default', true)->first()
        );

        if ($this->currentLanguage) {
            App::setLocale($this->currentLanguage->code);
        }
    }

    /**
     * Load translation files for current language
     */
    protected function loadTranslations(): void
    {
        if (!$this->currentLanguage) {
            return;
        }

        $langCode = $this->currentLanguage->code;
        
        // Load JSON translations
        $this->loadJsonTranslations($langCode);
        
        // Load PHP translations
        $this->loadPhpTranslations($langCode);
        
        // Load fallback translations (English)
        if ($langCode !== 'en') {
            $this->loadFallbackTranslations();
        }
    }

    /**
     * Load JSON translation file
     */
    protected function loadJsonTranslations(string $langCode): void
    {
        $jsonPath = resource_path("lang/{$langCode}.json");
        
        if (File::exists($jsonPath)) {
            $content = File::get($jsonPath);
            $translations = json_decode($content, true);
            
            if (is_array($translations)) {
                $this->translations = array_merge($this->translations, $translations);
            }
        }
    }

    /**
     * Load PHP translation files
     */
    protected function loadPhpTranslations(string $langCode): void
    {
        $langDir = resource_path("lang/{$langCode}");
        
        if (File::isDirectory($langDir)) {
            $files = File::files($langDir);
            
            foreach ($files as $file) {
                if ($file->getExtension() === 'php') {
                    $filename = $file->getFilenameWithoutExtension();
                    $translations = File::getRequire($file->getPathname());
                    
                    if (is_array($translations)) {
                        $this->translations[$filename] = $translations;
                    }
                }
            }
        }
    }

    /**
     * Load fallback translations (English)
     */
    protected function loadFallbackTranslations(): void
    {
        // Load English JSON
        $jsonPath = resource_path("lang/en.json");
        if (File::exists($jsonPath)) {
            $content = File::get($jsonPath);
            $translations = json_decode($content, true);
            if (is_array($translations)) {
                $this->fallbackTranslations = array_merge($this->fallbackTranslations, $translations);
            }
        }

        // Load English PHP files
        $langDir = resource_path("lang/en");
        if (File::isDirectory($langDir)) {
            $files = File::files($langDir);
            foreach ($files as $file) {
                if ($file->getExtension() === 'php') {
                    $filename = $file->getFilenameWithoutExtension();
                    $translations = File::getRequire($file->getPathname());
                    if (is_array($translations)) {
                        $this->fallbackTranslations[$filename] = $translations;
                    }
                }
            }
        }
    }

    /**
     * Get translation for a key
     */
    public function get(string $key, array $replace = [], ?string $fallback = null): string
    {
        $translation = $this->findTranslation($key);
        
        if ($translation === null) {
            $translation = $this->findFallbackTranslation($key);
        }
        
        if ($translation === null) {
            $translation = $fallback ?? $key;
        }

        // Replace placeholders
        return $this->replacePlaceholders($translation, $replace);
    }

    /**
     * Alias for get() method to match helper function expectations
     */
    public function translate(string $key, array $replace = [], ?string $locale = null, ?string $fallback = null): string
    {
        return $this->get($key, $replace, $fallback);
    }

    /**
     * Translate the given message with pluralization
     */
    public function translateChoice(string $key, int $number, array $replace = [], ?string $locale = null): string
    {
        $translation = $this->translate($key, $replace, $locale);
        
        // Basic pluralization - Laravel's MessageSelector can be used for more complex rules
        if (str_contains($translation, '|')) {
            $parts = explode('|', $translation);
            if (count($parts) >= 2) {
                return $number === 1 ? trim($parts[0]) : trim($parts[1]);
            }
        }
        
        return $translation;
    }

    /**
     * Check if a translation exists
     */
    public function hasTranslation(string $key, ?string $locale = null): bool
    {
        $translations = $this->getTranslationsForLocale($locale);
        return $this->getNestedValue($translations, $key) !== null;
    }

    /**
     * Load translations for a specific language
     */
    public function loadTranslationsForLanguage(string $langCode): array
    {
        $cacheKey = "translations.{$langCode}";
        
        return Cache::remember($cacheKey, 3600, function () use ($langCode) {
            $translations = [];
            
            // Load JSON translations
            $jsonPath = resource_path("lang/{$langCode}.json");
            if (File::exists($jsonPath)) {
                $content = json_decode(File::get($jsonPath), true);
                if (is_array($content)) {
                    $translations = array_merge($translations, $content);
                }
            }
            
            // Load PHP translations
            $langDir = resource_path("lang/{$langCode}");
            if (File::isDirectory($langDir)) {
                $files = File::files($langDir);
                foreach ($files as $file) {
                    if ($file->getExtension() === 'php') {
                        $filename = $file->getFilenameWithoutExtension();
                        $content = File::getRequire($file->getPathname());
                        if (is_array($content)) {
                            $translations[$filename] = $content;
                        }
                    }
                }
            }
            
            return $translations;
        });
    }

    /**
     * Find translation in current language
     */
    protected function findTranslation(string $key): ?string
    {
        return $this->getNestedValue($this->translations, $key);
    }

    /**
     * Find translation in fallback language
     */
    protected function findFallbackTranslation(string $key): ?string
    {
        return $this->getNestedValue($this->fallbackTranslations, $key);
    }

    /**
     * Get nested value from array using dot notation
     */
    protected function getNestedValue(array $array, string $key): ?string
    {
        $keys = explode('.', $key);
        $value = $array;

        foreach ($keys as $k) {
            if (!is_array($value) || !array_key_exists($k, $value)) {
                return null;
            }
            $value = $value[$k];
        }

        return is_string($value) ? $value : null;
    }

    /**
     * Replace placeholders in translation
     */
    protected function replacePlaceholders(string $translation, array $replace): string
    {
        foreach ($replace as $key => $value) {
            $translation = str_replace(":{$key}", $value, $translation);
        }

        return $translation;
    }

    /**
     * Get translations for a specific locale
     */
    protected function getTranslationsForLocale(?string $locale = null): array
    {
        if ($locale && $locale !== $this->currentLanguage?->code) {
            return $this->loadTranslationsForLanguage($locale);
        }
        
        return $this->translations;
    }

    /**
     * Get current language
     */
    public function getCurrentLanguage(): ?Language
    {
        return $this->currentLanguage;
    }

    /**
     * Switch to a different language
     */
    public function switchLanguage(string $langCode): bool
    {
        $language = Language::where('code', $langCode)
            ->where('is_active', true)
            ->first();

        if (!$language) {
            return false;
        }

        $this->currentLanguage = $language;
        App::setLocale($langCode);
        
        // Store in session
        if (function_exists('session')) {
            try {
                session(['locale' => $langCode]);
            } catch (\Exception $e) {
                // Session might not be available
            }
        }

        // Reload translations for new language
        $this->loadTranslations();

        return true;
    }

    /**
     * Get all available languages
     */
    public function getAvailableLanguages(): \Illuminate\Database\Eloquent\Collection
    {
        return Cache::remember('available_languages', 3600, function () {
            return Language::where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();
        });
    }

    /**
     * Get all active languages (alias for getAvailableLanguages)
     */
    public function getLanguages()
    {
        return $this->getAvailableLanguages();
    }

    /**
     * Check if current language is RTL
     */
    public function isRtl(?string $langCode = null): bool
    {
        if ($langCode) {
            $language = Language::where('code', $langCode)->first();
            return $language && $language->direction === 'rtl';
        }
        
        return $this->currentLanguage && $this->currentLanguage->direction === 'rtl';
    }

    /**
     * Get text direction
     */
    public function getDirection(): string
    {
        return $this->isRtl() ? 'rtl' : 'ltr';
    }

    /**
     * Format date according to current language
     */
    public function formatDate(\DateTime|string $date, ?string $format = null): string
    {
        if (is_string($date)) {
            $date = new \DateTime($date);
        }

        $locale = $this->currentLanguage?->code ?? 'en';
        $format = $format ?? ($this->currentLanguage?->date_format ?? 'Y-m-d');

        // Use intl extension if available
        if (extension_loaded('intl')) {
            $formatter = new \IntlDateFormatter($locale, \IntlDateFormatter::MEDIUM, \IntlDateFormatter::NONE);
            return $formatter->format($date);
        }

        return $date->format($format);
    }

    /**
     * Format number according to current language
     */
    public function formatNumber(float $number, int $decimals = 2): string
    {
        $locale = $this->currentLanguage?->code ?? 'en';

        if (extension_loaded('intl')) {
            $formatter = new \NumberFormatter($locale, \NumberFormatter::DECIMAL);
            $formatter->setAttribute(\NumberFormatter::FRACTION_DIGITS, $decimals);
            return $formatter->format($number);
        }

        return number_format($number, $decimals);
    }

    /**
     * Clear language cache
     */
    public function clearCache(): void
    {
        $languages = Language::pluck('code');
        foreach ($languages as $code) {
            Cache::forget("language.{$code}");
        }
    }

    /**
     * Clear translation cache
     */
    public function clearTranslationCache(): void
    {
        $languages = $this->getLanguages();
        
        foreach ($languages as $language) {
            Cache::forget("translations.{$language->code}");
            Cache::forget("language.{$language->code}");
        }
        
        Cache::forget('active_languages');
        Cache::forget('available_languages');
    }

    /**
     * Get translation completion percentage for a language
     */
    public function getTranslationCompletion(string $langCode): float
    {
        $defaultLang = Language::where('is_default', true)->first();
        if (!$defaultLang || $langCode === $defaultLang->code) {
            return 100.0;
        }

        // Count translations in default language
        $defaultTranslations = $this->countTranslations($defaultLang->code);
        
        // Count translations in target language
        $targetTranslations = $this->countTranslations($langCode);

        if ($defaultTranslations === 0) {
            return 100.0;
        }

        return ($targetTranslations / $defaultTranslations) * 100;
    }

    /**
     * Count total translations for a language
     */
    protected function countTranslations(string $langCode): int
    {
        $count = 0;

        // Count JSON translations
        $jsonPath = resource_path("lang/{$langCode}.json");
        if (File::exists($jsonPath)) {
            $content = json_decode(File::get($jsonPath), true);
            if (is_array($content)) {
                $count += count($content);
            }
        }

        // Count PHP translations
        $langDir = resource_path("lang/{$langCode}");
        if (File::isDirectory($langDir)) {
            $files = File::files($langDir);
            foreach ($files as $file) {
                if ($file->getExtension() === 'php') {
                    $translations = File::getRequire($file->getPathname());
                    if (is_array($translations)) {
                        $count += $this->countNestedArray($translations);
                    }
                }
            }
        }

        return $count;
    }

    /**
     * Recursively count array elements
     */
    protected function countNestedArray(array $array): int
    {
        $count = 0;
        foreach ($array as $value) {
            if (is_array($value)) {
                $count += $this->countNestedArray($value);
            } else {
                $count++;
            }
        }
        return $count;
    }
}
