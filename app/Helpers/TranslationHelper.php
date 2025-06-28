<?php

if (!function_exists('__t')) {
    /**
     * Translate the given message using the custom translation service.
     *
     * @param string|null $key
     * @param array $replace
     * @param string|null $locale
     * @return string
     */
    function __t(?string $key = null, array $replace = [], ?string $locale = null): string
    {
        return app(\App\Services\TranslationService::class)->translate($key, $replace, $locale);
    }
}

if (!function_exists('trans_choice')) {
    /**
     * Translate the given message with pluralization using the custom translation service.
     *
     * @param string $key
     * @param int $number
     * @param array $replace
     * @param string|null $locale
     * @return string
     */
    function trans_choice(string $key, int $number, array $replace = [], ?string $locale = null): string
    {
        return app(\App\Services\TranslationService::class)->translateChoice($key, $number, $replace, $locale);
    }
}

if (!function_exists('get_current_language')) {
    /**
     * Get the current language
     *
     * @return \App\Models\Language|null
     */
    function get_current_language(): ?\App\Models\Language
    {
        return app(\App\Services\TranslationService::class)->getCurrentLanguage();
    }
}

if (!function_exists('get_current_direction')) {
    /**
     * Get the current language direction (ltr or rtl)
     *
     * @return string
     */
    function get_current_direction(): string
    {
        return app(\App\Services\TranslationService::class)->getDirection();
    }
}

if (!function_exists('is_rtl')) {
    /**
     * Check if current language is RTL
     *
     * @return bool
     */
    function is_rtl(): bool
    {
        return app(\App\Services\TranslationService::class)->isRtl();
    }
}

if (!function_exists('switch_language')) {
    /**
     * Switch to a specific language
     *
     * @param string $langCode
     * @return bool
     */
    function switch_language(string $langCode): bool
    {
        return app(\App\Services\TranslationService::class)->switchLanguage($langCode);
    }
}

if (!function_exists('get_languages')) {
    /**
     * Get all active languages
     *
     * @return \Illuminate\Database\Eloquent\Collection
     */
    function get_languages(): \Illuminate\Database\Eloquent\Collection
    {
        return app(\App\Services\TranslationService::class)->getLanguages();
    }
}

if (!function_exists('format_date_localized')) {
    /**
     * Format date according to current language
     *
     * @param \DateTime|string $date
     * @param string $format
     * @return string
     */
    function format_date_localized($date, string $format = 'Y-m-d'): string
    {
        return app(\App\Services\TranslationService::class)->formatDate($date, $format);
    }
}

if (!function_exists('format_number_localized')) {
    /**
     * Format number according to current language
     *
     * @param float $number
     * @param int $decimals
     * @return string
     */
    function format_number_localized(float $number, int $decimals = 2): string
    {
        return app(\App\Services\TranslationService::class)->formatNumber($number, $decimals);
    }
}

if (!function_exists('is_rtl_language')) {
    /**
     * Check if a language is RTL
     *
     * @param string|null $langCode
     * @return bool
     */
    function is_rtl_language(?string $langCode = null): bool
    {
        return app(\App\Services\TranslationService::class)->isRtl($langCode);
    }
}

if (!function_exists('get_translation_completion')) {
    /**
     * Get translation completion percentage for a language
     *
     * @param string $langCode
     * @return float
     */
    function get_translation_completion(string $langCode): float
    {
        return app(\App\Services\TranslationService::class)->getTranslationCompletion($langCode);
    }
}
