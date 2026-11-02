<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Services\TranslationService;
use Inertia\Inertia;

class ComingSoonMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $comingSoonEnabled = filter_var(GlobalSetting::getSetting('coming_soon_enabled', false), FILTER_VALIDATE_BOOLEAN);

        if (!$comingSoonEnabled) {
            return $next($request);
        }

        // Allow admins to bypass coming soon
        if (auth()->check() && auth()->user()->can('view-settings')) {
            return $next($request);
        }

        $path = $request->path();

        // Allow admin, api, auth, assets, and fonts routes
        $ignoredPrefixes = [
            'admin',
            'api',
            'login',
            'register',
            'forgot-password',
            'reset-password',
            'email',
            'magic-link',
            'sanctum',
            // assets (prod + dev)
            'fonts.css',
            'storage',
            'media',
            'build',
            'css',
            'js',
            'images',
            'favicon.ico',
            'app-favicon.ico',
            '@vite',          // dev: Vite client
            'resources',      // dev: Vite served resources
            'vite',           // dev: Vite hot endpoints
            'hot',            // dev: Vite hot file
            'node_modules',   // dev: Vite deps
            'livewire',       // if livewire assets present
            'coming-soon',    // password verify endpoint
        ];

        foreach ($ignoredPrefixes as $prefix) {
            if (Str::startsWith($path, $prefix)) {
                return $next($request);
            }
        }

        // Load translations and language data for coming soon page (non-Inertia)
        /** @var TranslationService $translationService */
        $translationService = app(TranslationService::class);

        // Password protection check — allow through if visitor has a valid access cookie
        $passwordRequired = false;
        $passwordEnabled = filter_var(GlobalSetting::getSetting('coming_soon_password_enabled', false), FILTER_VALIDATE_BOOLEAN);
        if ($passwordEnabled) {
            $storedToken = GlobalSetting::getSetting('coming_soon_access_token', null);
            $cookieValue = $request->cookie('coming_soon_access');
            if (is_string($storedToken) && $storedToken !== '' && is_string($cookieValue) && hash_equals($storedToken, $cookieValue)) {
                return $next($request);
            }
            $passwordRequired = true;
        }
        $currentLanguage = $translationService->getCurrentLanguage();

        // Prefer frontend languages (same as Inertia shared data)
        $languages = $translationService->getFrontendLanguages();

        // Load frontend translations for current language
        $frontendTranslations = $currentLanguage
            ? $translationService->loadFrontendTranslationsForLanguage($currentLanguage->code)
            : [];

        // Load translations for all active frontend languages to allow client-side switching without reload
        $allFrontendTranslations = [];
        foreach ($languages as $lang) {
            if ($lang->is_frontend_active) {
                $allFrontendTranslations[$lang->code] = $translationService->loadFrontendTranslationsForLanguage($lang->code);
            }
        }

        // Coming soon title/message – fallback to translation keys if available
        $title = GlobalSetting::getSetting('coming_soon_title', $translationService->get('frontend.home.why.title', [], 'Coming Soon'));
        $message = GlobalSetting::getSetting('coming_soon_message', $translationService->get('frontend.coming_soon.message', [], 'We are working hard to launch soon. Stay tuned!'));

        // Prefer storing expiry in global settings so admins can manage it from the UI.
        $launchDate = null;
        $expiryEnabled = filter_var(GlobalSetting::getSetting('coming_soon_expiry_enabled', false), FILTER_VALIDATE_BOOLEAN);
        $expiryDateSetting = GlobalSetting::getSetting('coming_soon_expiry_date', null);

        if ($expiryEnabled && $expiryDateSetting) {
            try {
                $expiryVal = trim($expiryDateSetting, '"\'');
                $parsedDate = \Carbon\Carbon::parse($expiryVal);

                // If expiry has passed, auto-disable coming soon for future requests and log it.
                if ($parsedDate->isPast()) {
                    \Log::info('Coming soon expiry reached, disabling coming soon. Expiry: ' . $expiryVal);
                    // Persist the change so site stays live
                    GlobalSetting::setSetting('coming_soon_enabled', false);
                    $comingSoonEnabled = false;
                    $launchDate = $parsedDate->toIso8601String();
                } else {
                    $launchDate = $parsedDate->toIso8601String();
                }
            } catch (\Exception $e) {
                \Log::error('Failed to parse coming_soon_expiry_date from settings: ' . $e->getMessage(), ['value' => $expiryDateSetting]);
                $launchDate = null;
            }
        } else {
            // Fallback to .env if settings not set
            $launchDateEnv = env('COMING_SOON_EXPIRY_DATE');
            if ($launchDateEnv) {
                try {
                    // Remove quotes if present (in case .env has quotes around the value)
                    $launchDateEnv = trim($launchDateEnv, '"\'');
                    
                    // Try to parse the date and convert to ISO 8601 format for JavaScript
                    $parsedDate = \Carbon\Carbon::parse($launchDateEnv);
                    
                    // Ensure the date is in the future, otherwise it might cause issues
                    if ($parsedDate->isFuture()) {
                        $launchDate = $parsedDate->toIso8601String();
                    } else {
                        // If date is in the past, log a warning but still use it
                        \Log::warning('COMING_SOON_EXPIRY_DATE is in the past: ' . $launchDateEnv);
                        $launchDate = $parsedDate->toIso8601String();
                    }
                } catch (\Exception $e) {
                    // If parsing fails, log the error
                    \Log::error('Failed to parse COMING_SOON_EXPIRY_DATE: ' . $e->getMessage(), [
                        'value' => $launchDateEnv
                    ]);
                    $launchDate = null;
                }
            }
        }

        $chatEnabledGlobal = filter_var(GlobalSetting::getSetting('chat_widget_enabled', true), FILTER_VALIDATE_BOOLEAN);
        $chatShowOnComingSoon = filter_var(GlobalSetting::getSetting('chat_widget_show_on_coming_soon', true), FILTER_VALIDATE_BOOLEAN);
        $chatEnabled = $chatEnabledGlobal && $chatShowOnComingSoon;

        // Shape language data for frontend (align with Inertia shared props)
        $languagesForFrontend = $languages->map(function ($language) {
            return [
                'id' => $language->id,
                'name' => $language->name,
                'native_name' => $language->native_name ?? $language->name,
                'code' => $language->code,
                'direction' => $language->is_rtl ? 'rtl' : 'ltr',
                'is_active' => $language->is_active,
                'is_frontend_active' => $language->is_frontend_active,
                'is_frontend_default' => $language->is_frontend_default ?? false,
                'is_default' => $language->is_default,
                'is_rtl' => $language->is_rtl,
                'flag_icon' => $language->flag_icon,
                'flag_emoji' => $language->flag_emoji,
            ];
        })->values()->toArray();

        $currentLanguageFrontend = $currentLanguage ? [
            'id' => $currentLanguage->id,
            'name' => $currentLanguage->name,
            'native_name' => $currentLanguage->native_name ?? $currentLanguage->name,
            'code' => $currentLanguage->code,
            'direction' => $currentLanguage->is_rtl ? 'rtl' : 'ltr',
            'is_active' => $currentLanguage->is_active,
            'is_frontend_active' => $currentLanguage->is_frontend_active,
            'is_frontend_default' => $currentLanguage->is_frontend_default ?? false,
            'is_default' => $currentLanguage->is_default,
            'is_rtl' => $currentLanguage->is_rtl,
            'flag_icon' => $currentLanguage->flag_icon,
            'flag_emoji' => $currentLanguage->flag_emoji,
        ] : null;

        // If this is an Inertia/XHR request, return an Inertia location so the client
        // performs a full page visit instead of treating the HTML as a partial response
        // (which can cause Inertia to show the HTML in a modal).
        if ($request->header('X-Inertia')) {
            return Inertia::location(url('/'));
        }

        return response()->view('coming-soon', [
            'title' => $title,
            'message' => $message,
            'launchDate' => $launchDate,
            'chatEnabled' => $chatEnabled,
            'languages' => $languagesForFrontend,
            'currentLanguage' => $currentLanguageFrontend,
            'frontendTranslations' => $frontendTranslations,
            'allFrontendTranslations' => $allFrontendTranslations,
            'passwordRequired' => $passwordRequired,
        ], 503);
    }
}

