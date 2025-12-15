<?php

namespace App\Services;

use App\Models\Language;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class TranslationService
{
    protected array $translations = [];
    protected array $fallbackTranslations = [];

    public function __construct()
    {
        $this->loadTranslations();
    }

    /**
     * Load translation files for current language
     */
    protected function loadTranslations(): void
    {
        $currentLanguage = $this->getCurrentLanguage();
        
        if (!$currentLanguage) {
            return;
        }

        $langCode = $currentLanguage->code;
        
        // Reset translations before loading new ones
        $this->translations = [];
        $this->fallbackTranslations = [];
        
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
     * Load frontend translations for a specific language
     */
    public function loadFrontendTranslationsForLanguage(string $langCode): array
    {
        $frontendPath = resource_path("lang/{$langCode}/frontend.php");

        // Bust cache when translation file changes by using filemtime in the key
        $version = File::exists($frontendPath) ? File::lastModified($frontendPath) : time();
        $cacheKey = "translations.frontend.{$langCode}.{$version}";
        
        return Cache::remember($cacheKey, 3600, function () use ($frontendPath) {
            $translations = [];
            
            if (File::exists($frontendPath)) {
                $content = File::getRequire($frontendPath);
                if (is_array($content)) {
                    $translations = array_merge($translations, $content);
                }
            }
            
            return $translations;
        });
    }

    /**
     * Load admin translations for a specific language
     */
    public function loadAdminTranslationsForLanguage(string $langCode): array
    {
        $cacheKey = "translations.admin.{$langCode}";
        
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
            
            // Load PHP translations (excluding frontend.php)
            $langDir = resource_path("lang/{$langCode}");
            if (File::isDirectory($langDir)) {
                $files = File::files($langDir);
                foreach ($files as $file) {
                    if ($file->getExtension() === 'php' && $file->getFilenameWithoutExtension() !== 'frontend') {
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
        if ($locale) {
            $currentLanguage = $this->getCurrentLanguage();
            if ($currentLanguage && $locale !== $currentLanguage->code) {
                return $this->loadTranslationsForLanguage($locale);
            }
        }
        
        return $this->translations;
    }

    /**
     * Get current language - dynamically determines based on context (admin/frontend)
     */
    public function getCurrentLanguage(): ?Language
    {
        $isAdmin = $this->isAdminContext();
        
        // Use context-specific session key
        $sessionKey = $isAdmin ? 'admin_locale' : 'frontend_locale';
        
        // Check if user has selected a language in session (context-specific)
        $sessionLangCode = session($sessionKey);
        if ($sessionLangCode) {
            $sessionLanguage = Language::where('code', $sessionLangCode)->first();
            if ($sessionLanguage) {
                return $sessionLanguage;
            }
        }

        // Fallback to default language for the context
        if ($isAdmin) {
            $defaultLanguage = Language::adminDefault()->first();
        } else {
            $defaultLanguage = Language::frontendDefault()->first();
        }

        // Fallback to general default if no context-specific default
        if (!$defaultLanguage) {
            $defaultLanguage = Language::where('is_default', true)->first();
        }

        return $defaultLanguage;
    }

    /**
     * Determine if we're in admin context
     */
    protected function isAdminContext(): bool
    {
        // Check if running in console
        if (app()->runningInConsole()) {
            return false;
        }
        
        // Check request path
        if (request()) {
            $path = request()->path();
            
            // Admin routes typically start with 'admin'
            if (str_starts_with($path, 'admin')) {
                return true;
            }
            
            // Check if current route has admin middleware or is in admin group
            $route = request()->route();
            if ($route) {
                $middleware = $route->gatherMiddleware();
                if (in_array('admin', $middleware) || in_array('auth:admin', $middleware)) {
                    return true;
                }
                
                // Check route name prefix
                $routeName = $route->getName();
                if ($routeName && str_starts_with($routeName, 'admin.')) {
                    return true;
                }
            }
        }
        
        return false;
    }

    /**
     * Switch to a different language
     */
    public function switchLanguage(string $langCode): bool
    {
        $isAdmin = $this->isAdminContext();
        
        // Validate language exists and is active for the context
        $query = Language::where('code', $langCode)->where('is_active', true);
        
        if ($isAdmin) {
            $query->where('is_admin_active', true);
        } else {
            $query->where('is_frontend_active', true);
        }
        
        $language = $query->first();

        if (!$language) {
            return false;
        }

        // Set session locale with context-specific key
        if (function_exists('session')) {
            try {
                // Use separate session keys for admin and frontend
                $sessionKey = $isAdmin ? 'admin_locale' : 'frontend_locale';
                session([$sessionKey => $langCode]);
            } catch (\Exception $e) {
                // Session might not be available
            }
        }

        // Set app locale
        App::setLocale($langCode);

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
     * Get all active admin languages
     */
    public function getAdminLanguages(): \Illuminate\Database\Eloquent\Collection
    {
        return Language::adminActive()->get();
    }

    /**
     * Get all active frontend languages
     */
    public function getFrontendLanguages(): \Illuminate\Database\Eloquent\Collection
    {
        return Language::frontendActive()->get();
    }

    /**
     * Get admin default language
     */
    public function getAdminDefaultLanguage(): ?Language
    {
        return Language::adminDefault()->first();
    }

    /**
     * Get frontend default language
     */
    public function getFrontendDefaultLanguage(): ?Language
    {
        return Language::frontendDefault()->first();
    }

    /**
     * Check if current language is RTL
     */
    public function isRtl(?string $langCode = null): bool
    {
        if ($langCode) {
            // For explicit language code, get fresh data
            $language = Language::where('code', $langCode)->where('is_active', true)->first();
            return $language ? (bool) $language->is_rtl : false;
        }
        
        // For current language, get fresh data from session/locale instead of relying on currentLanguage property
        $currentLangCode = App::getLocale();
        
        if (function_exists('session')) {
            try {
                $sessionLang = session('locale');
                if ($sessionLang) {
                    $currentLangCode = $sessionLang;
                }
            } catch (\Exception $e) {
                // Session might not be available
            }
        }
        
        // Get fresh language data for current locale
        $language = Language::where('code', $currentLangCode)->where('is_active', true)->first();
        return $language ? (bool) $language->is_rtl : false;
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

        $currentLanguage = $this->getCurrentLanguage();
        $locale = $currentLanguage?->code ?? 'en';
        $format = $format ?? ($currentLanguage?->date_format ?? 'Y-m-d');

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
        $currentLanguage = $this->getCurrentLanguage();
        $locale = $currentLanguage?->code ?? 'en';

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

    /**
     * Test method to verify service methods are being called
     */
    public function testMethod(): string
    {
        echo "[TEST] testMethod() called successfully!\n";
        return "Service methods are working!";
    }

    /**
     * Get the default language from database (context-aware)
     */
    public function getDefaultLanguage(): ?Language
    {
        $isAdmin = $this->isAdminContext();
        
        if ($isAdmin) {
            return $this->getAdminDefaultLanguage();
        } else {
            return $this->getFrontendDefaultLanguage();
        }
    }
}
