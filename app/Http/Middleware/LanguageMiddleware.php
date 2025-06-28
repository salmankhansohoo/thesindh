<?php

namespace App\Http\Middleware;

use App\Services\TranslationService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Session;
use Symfony\Component\HttpFoundation\Response;

class LanguageMiddleware
{
    protected TranslationService $translationService;

    public function __construct(TranslationService $translationService)
    {
        $this->translationService = $translationService;
    }

    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Check for language parameter in URL
        if ($request->has('lang')) {
            $langCode = $request->get('lang');

            // Switch language if valid
            if ($this->translationService->switchLanguage($langCode)) {
                // Store in session for future requests
                Session::put('locale', $langCode);

                // If it's an AJAX request, return success
                if ($request->ajax()) {
                    return response()->json([
                        'success' => true,
                        'language' => $langCode,
                        'direction' => $this->translationService->getDirection()
                    ]);
                }

                // For regular requests, redirect to remove the lang parameter
                $url = $request->fullUrlWithoutQuery(['lang']);
                return redirect($url);
            }
        }

        // Check for language in session
        if (Session::has('locale')) {
            $sessionLang = Session::get('locale');
            $this->translationService->switchLanguage($sessionLang);
        } else {
            // No session language set, ALWAYS use default language from database first
            $defaultLanguage = $this->translationService->getDefaultLanguage();
            if ($defaultLanguage) {
                $this->translationService->switchLanguage($defaultLanguage->code);
                Session::put('locale', $defaultLanguage->code);
            }
            // Note: Removed browser detection as it was interfering with default language
        }

        return $next($request);
    }

    /**
     * Detect and set language based on browser preferences
     */
    protected function detectBrowserLanguage(Request $request): void
    {
        $acceptLanguage = $request->header('Accept-Language');

        if (!$acceptLanguage) {
            return;
        }

        // Parse Accept-Language header
        $languages = [];
        $acceptedLanguages = explode(',', $acceptLanguage);

        foreach ($acceptedLanguages as $lang) {
            $lang = trim($lang);
            if (strpos($lang, ';') !== false) {
                [$langCode, $quality] = explode(';', $lang, 2);
                $quality = (float) str_replace('q=', '', $quality);
            } else {
                $langCode = $lang;
                $quality = 1.0;
            }

            // Extract base language code (e.g., 'en' from 'en-US')
            $baseLang = substr($langCode, 0, 2);
            $languages[$baseLang] = $quality;
        }

        // Sort by quality (preference)
        arsort($languages);

        // Get available languages
        $availableLanguages = $this->translationService->getLanguages()
            ->pluck('code')
            ->toArray();

        // Find the best match
        foreach ($languages as $langCode => $quality) {
            if (in_array($langCode, $availableLanguages)) {
                $this->translationService->switchLanguage($langCode);
                Session::put('locale', $langCode);
                break;
            }
        }
    }
}
