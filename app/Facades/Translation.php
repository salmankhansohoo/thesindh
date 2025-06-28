<?php

namespace App\Facades;

use Illuminate\Support\Facades\Facade;

/**
 * @method static string translate(?string $key = null, array $replace = [], ?string $locale = null)
 * @method static string translateChoice(string $key, int $number, array $replace = [], ?string $locale = null)
 * @method static \App\Models\Language|null getCurrentLanguage()
 * @method static string getDirection()
 * @method static bool isRtl()
 * @method static bool switchLanguage(string $langCode)
 * @method static \Illuminate\Database\Eloquent\Collection getLanguages()
 * @method static string formatDate($date, string $format = 'Y-m-d')
 * @method static string formatNumber(float $number, int $decimals = 2)
 * @method static float getTranslationCompletion(string $langCode)
 * @method static array loadTranslationsForLanguage(string $langCode)
 * @method static void clearTranslationCache()
 * @method static bool hasTranslation(string $key, ?string $locale = null)
 *
 * @see \App\Services\TranslationService
 */
class Translation extends Facade
{
    /**
     * Get the registered name of the component.
     *
     * @return string
     */
    protected static function getFacadeAccessor()
    {
        return \App\Services\TranslationService::class;
    }
}
