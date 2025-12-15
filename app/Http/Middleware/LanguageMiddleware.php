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
        // Determine if we're in admin context
        $isAdmin = $request->is('admin/*') || 
                   ($request->route() && str_starts_with($request->route()->getName() ?? '', 'admin.'));
        
        // Use separate session keys for admin and frontend
        $sessionKey = $isAdmin ? 'admin_locale' : 'frontend_locale';

        // Check for language parameter in URL (only allow if it's valid for the context)
        if ($request->has('lang')) {
            $langCode = $request->get('lang');

            // For admin routes, ignore language changes from frontend
            // Only allow language changes if explicitly requested from admin panel
            if ($isAdmin) {
                // Admin routes: ignore lang parameter unless it's a valid admin language
                // This prevents frontend language changes from affecting admin
                $adminLanguage = \App\Models\Language::where('code', $langCode)
                    ->where('is_active', true)
                    ->where('is_admin_active', true)
                    ->first();
                
                if (!$adminLanguage) {
                    // Invalid or frontend-only language, ignore it
                    $url = $request->fullUrlWithoutQuery(['lang']);
                    return redirect($url);
                }
            }

            // Switch language if valid
            if ($this->translationService->switchLanguage($langCode)) {
                // Store in appropriate session key
                Session::put($sessionKey, $langCode);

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

        // Check for language in appropriate session
        if (Session::has($sessionKey)) {
            $sessionLang = Session::get($sessionKey);
            $this->translationService->switchLanguage($sessionLang);
        } else {
            // No session language set, use default language for the context
            if ($isAdmin) {
                // Admin: Always use admin default language (usually English)
                $defaultLanguage = $this->translationService->getAdminDefaultLanguage();
            } else {
                // Frontend: Use frontend default language
                $defaultLanguage = $this->translationService->getFrontendDefaultLanguage();
            }
            
            if ($defaultLanguage) {
                $this->translationService->switchLanguage($defaultLanguage->code);
                Session::put($sessionKey, $defaultLanguage->code);
            }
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
