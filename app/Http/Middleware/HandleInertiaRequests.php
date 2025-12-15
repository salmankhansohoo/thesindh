<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        // Get translation service instance
        $translationService = app(\App\Services\TranslationService::class);
        $currentLanguage = $translationService->getCurrentLanguage();

        // Determine if we're in admin context to get appropriate languages
        $isAdmin = request()->is('admin/*') ||
                   (request()->route() && str_starts_with(request()->route()->getName() ?? '', 'admin.'));

        // Get languages based on context
        $languages = $isAdmin
            ? $translationService->getAdminLanguages()
            : $translationService->getFrontendLanguages();

        // Get font service for frontend settings
        $fontService = app(\App\Services\FontService::class);
        
        // Get frontend global settings
        $frontendSettings = [
            'fonts' => $fontService->getFontSettings(),
            'appearance' => [
                'site_name' => \App\Models\GlobalSetting::getSetting('site_name', config('app.name')),
                'site_description' => \App\Models\GlobalSetting::getSetting('site_description', ''),
                'site_logo' => \App\Models\GlobalSetting::getSetting('site_logo', ''),
                'site_favicon' => \App\Models\GlobalSetting::getSetting('site_favicon', ''),
                'primary_color' => \App\Models\GlobalSetting::getSetting('primary_color', '#3B82F6'),
                'secondary_color' => \App\Models\GlobalSetting::getSetting('secondary_color', '#6B7280'),
                'accent_color' => \App\Models\GlobalSetting::getSetting('accent_color', '#10B981'),
                'dark_mode_enabled' => (bool) \App\Models\GlobalSetting::getSetting('dark_mode_enabled', true),
                'auto_dark_mode' => (bool) \App\Models\GlobalSetting::getSetting('auto_dark_mode', true),
            ],
            'seo' => [
                'default_meta_title' => \App\Models\GlobalSetting::getSetting('default_meta_title', ''),
                'default_meta_description' => \App\Models\GlobalSetting::getSetting('default_meta_description', ''),
                'default_meta_keywords' => \App\Models\GlobalSetting::getSetting('default_meta_keywords', ''),
                'google_analytics_id' => \App\Models\GlobalSetting::getSetting('google_analytics_id', ''),
                'facebook_pixel_id' => \App\Models\GlobalSetting::getSetting('facebook_pixel_id', ''),
            ],
            'social' => [
                'facebook_url' => \App\Models\GlobalSetting::getSetting('facebook_url', ''),
                'twitter_url' => \App\Models\GlobalSetting::getSetting('twitter_url', ''),
                'instagram_url' => \App\Models\GlobalSetting::getSetting('instagram_url', ''),
                'linkedin_url' => \App\Models\GlobalSetting::getSetting('linkedin_url', ''),
                'youtube_url' => \App\Models\GlobalSetting::getSetting('youtube_url', ''),
            ],
            'contact' => [
                'contact_email' => \App\Models\GlobalSetting::getSetting('contact_email', ''),
                'contact_phone' => \App\Models\GlobalSetting::getSetting('contact_phone', ''),
                'contact_address' => \App\Models\GlobalSetting::getSetting('contact_address', ''),
            ],
            'urls' => [
                'blog_url_pattern' => \App\Models\GlobalSetting::getSetting('blog_url_pattern', '/blog'),
                'page_url_structure' => \App\Models\GlobalSetting::getSetting('page_url_structure', '/{slug}'),
                'post_url_structure' => \App\Models\GlobalSetting::getSetting('post_url_structure', '/blog/{slug}'),
            ],
            'chat_widget_enabled' => (bool) \App\Models\GlobalSetting::getSetting('chat_widget_enabled', true),
        ];

        // Add language-specific font settings if we have a current language
        if ($currentLanguage) {
            $frontendSettings['fonts']['language'] = $fontService->getLanguageFontSettings($currentLanguage->code);
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'languages' => $languages->map(function ($language) {
                    return [
                        'id' => $language->id,
                        'name' => $language->name,
                        'code' => $language->code,
                        'direction' => $language->is_rtl ? 'rtl' : 'ltr',
                        'is_active' => $language->is_active,
                        'is_admin_active' => $language->is_admin_active,
                        'is_frontend_active' => $language->is_frontend_active,
                        'is_default' => $language->is_default,
                        'is_admin_default' => $language->is_admin_default,
                        'is_frontend_default' => $language->is_frontend_default,
                        'is_rtl' => $language->is_rtl,
                        'flag_icon' => $language->flag_icon,
                        'frontend_font_family' => $language->frontend_font_family,
                        'frontend_body_font_family' => $language->frontend_body_font_family,
                        'frontend_heading_font_family' => $language->frontend_heading_font_family,
                        'flag' => $language->flag_emoji ?: $language->flag_icon,
                        'flag_display' => $language->getFlagDisplay(),
                    ];
                })
                ->toArray(),
            'currentLanguage' => $currentLanguage ? [
                'id' => $currentLanguage->id,
                'name' => $currentLanguage->name,
                'code' => $currentLanguage->code,
                'direction' => $currentLanguage->is_rtl ? 'rtl' : 'ltr',
                'is_active' => $currentLanguage->is_active,
                'is_admin_active' => $currentLanguage->is_admin_active,
                'is_frontend_active' => $currentLanguage->is_frontend_active,
                'is_default' => $currentLanguage->is_default,
                'is_admin_default' => $currentLanguage->is_admin_default,
                'is_frontend_default' => $currentLanguage->is_frontend_default,
                'is_rtl' => $currentLanguage->is_rtl,
                'flag_icon' => $currentLanguage->flag_icon,
                'frontend_font_family' => $currentLanguage->frontend_font_family,
                'frontend_body_font_family' => $currentLanguage->frontend_body_font_family,
                'frontend_heading_font_family' => $currentLanguage->frontend_heading_font_family,
            ] : null,
            'translations' => $currentLanguage
                ? [
                    'frontend' => $translationService->loadFrontendTranslationsForLanguage($currentLanguage->code),
                    'admin' => $request->user() ? $translationService->loadAdminTranslationsForLanguage($currentLanguage->code) : [],
                ]
                : [
                    'frontend' => [],
                    'admin' => [],
                ],
            'frontendSettings' => $frontendSettings,
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    // Always eager load roles and permissions for robustness
                    'permissions' => $request->user()->getAllPermissions()->pluck('slug')->unique()->values()->toArray(),
                    'roles' => $request->user()->roles()->with('permissions')->get()->map(function ($role) {
                        return [
                            'id' => $role->id,
                            'name' => $role->name,
                            'slug' => $role->slug,
                            'permissions' => $role->permissions->pluck('slug')->unique()->values()->toArray(),
                        ];
                    })->values()->toArray(),
                ] : null,
            ],
            'ziggy' => fn (): array => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
                'query' => $request->query(), // Added query parameters to Ziggy
            ],
            'flash' => [ // <-- ADD THIS BLOCK
                'success' => fn () => $request->session()->pull('success'), // Changed from get to pull
                'error' => fn () => $request->session()->pull('error'),     // Changed from get to pull
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'unreadChatCount' => $request->user() && $isAdmin 
                ? \App\Models\ChatMessage::where('sender_type', 'user')
                    ->where('is_read', false)
                    ->count()
                : 0,
        ];
    }
}
