<?php

namespace App\Http\Middleware;

use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Models\ChatMessage;
use App\Models\Comment;
use App\Models\GlobalSetting;
use App\Models\User;
use App\Services\UserContentVisibilityService;
use App\Services\FontService;
use App\Services\TranslationService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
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
        $translationService = app(TranslationService::class);
        $currentLanguage = $translationService->getCurrentLanguage();

        // Determine if we're in admin context to get appropriate languages
        $isAdmin = request()->is('admin/*') ||
                   (request()->route() && str_starts_with(request()->route()->getName() ?? '', 'admin.'));

        // Get languages based on context
        $languages = $isAdmin
            ? $translationService->getAdminLanguages()
            : $translationService->getFrontendLanguages();

        // Get font service for frontend settings
        $fontService = app(FontService::class);

        // Get frontend global settings
        $frontendSettings = [
            'fonts' => $fontService->getFontSettings(),
            'appearance' => [
                'site_name' => GlobalSetting::getSetting('site_name', config('app.name')),
                'site_description' => GlobalSetting::getSetting('site_description', ''),
                'site_logo' => GlobalSetting::getSetting('site_logo', ''),
                'site_favicon' => GlobalSetting::getSetting('site_favicon', ''),
                'primary_color' => GlobalSetting::getSetting('primary_color', '#3B82F6'),
                'secondary_color' => GlobalSetting::getSetting('secondary_color', '#6B7280'),
                'accent_color' => GlobalSetting::getSetting('accent_color', '#10B981'),
                'dark_mode_enabled' => (bool) GlobalSetting::getSetting('dark_mode_enabled', true),
                'auto_dark_mode' => (bool) GlobalSetting::getSetting('auto_dark_mode', true),
            ],
            'seo' => [
                'default_meta_title' => GlobalSetting::getSetting('default_meta_title', ''),
                'default_meta_description' => GlobalSetting::getSetting('default_meta_description', ''),
                'default_meta_keywords' => GlobalSetting::getSetting('default_meta_keywords', ''),
                'google_analytics_id' => GlobalSetting::getSetting('google_analytics_id', ''),
                'facebook_pixel_id' => GlobalSetting::getSetting('facebook_pixel_id', ''),
            ],
            'social' => [
                'facebook_url' => GlobalSetting::getSetting('facebook_url', ''),
                'twitter_url' => GlobalSetting::getSetting('twitter_url', ''),
                'instagram_url' => GlobalSetting::getSetting('instagram_url', ''),
                'linkedin_url' => GlobalSetting::getSetting('linkedin_url', ''),
                'youtube_url' => GlobalSetting::getSetting('youtube_url', ''),
            ],
            'contact' => [
                'contact_email' => GlobalSetting::getSetting('contact_email', ''),
                'contact_phone' => GlobalSetting::getSetting('contact_phone', ''),
                'contact_address' => GlobalSetting::getSetting('contact_address', ''),
            ],
            'urls' => [
                'blog_url_pattern' => GlobalSetting::getSetting('blog_url_pattern', '/blog'),
                'page_url_structure' => GlobalSetting::getSetting('page_url_structure', '/{slug}'),
                'post_url_structure' => GlobalSetting::getSetting('post_url_structure', '/blog/{slug}'),
            ],
            'chat_widget_enabled' => (bool) GlobalSetting::getSetting('chat_widget_enabled', true),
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
                    'native_name' => $language->native_name,
                    'locale' => $language->locale,
                    'code' => $language->code,
                    'direction' => $language->is_rtl ? 'rtl' : 'ltr',
                    'is_active' => $language->is_active,
                    'is_admin_active' => $language->is_admin_active,
                    'is_frontend_active' => $language->is_frontend_active,
                    'is_default' => $language->is_default,
                    'is_admin_default' => $language->is_admin_default,
                    'is_frontend_default' => $language->is_frontend_default,
                    'is_rtl' => $language->is_rtl,
                    'flag_emoji' => $language->flag_emoji,
                    'flag_icon' => $language->flag_icon,
                    'frontend_font_family' => $language->frontend_font_family,
                    'frontend_body_font_family' => $language->frontend_body_font_family,
                    'frontend_heading_font_family' => $language->frontend_heading_font_family,
                    'frontend_links_font_family' => $language->frontend_links_font_family,
                    'flag' => $language->flag_emoji ?: $language->flag_icon,
                    'flag_display' => $language->getFlagDisplay(),
                ];
            })
                ->toArray(),
            'currentLanguage' => $currentLanguage ? [
                'id' => $currentLanguage->id,
                'name' => $currentLanguage->name,
                'native_name' => $currentLanguage->native_name,
                'locale' => $currentLanguage->locale,
                'code' => $currentLanguage->code,
                'direction' => $currentLanguage->is_rtl ? 'rtl' : 'ltr',
                'is_active' => $currentLanguage->is_active,
                'is_admin_active' => $currentLanguage->is_admin_active,
                'is_frontend_active' => $currentLanguage->is_frontend_active,
                'is_default' => $currentLanguage->is_default,
                'is_admin_default' => $currentLanguage->is_admin_default,
                'is_frontend_default' => $currentLanguage->is_frontend_default,
                'is_rtl' => $currentLanguage->is_rtl,
                'flag_emoji' => $currentLanguage->flag_emoji,
                'flag_icon' => $currentLanguage->flag_icon,
                'frontend_font_family' => $currentLanguage->frontend_font_family,
                'frontend_body_font_family' => $currentLanguage->frontend_body_font_family,
                'frontend_heading_font_family' => $currentLanguage->frontend_heading_font_family,
                'frontend_links_font_family' => $currentLanguage->frontend_links_font_family,
                'flag' => $currentLanguage->flag_emoji ?: $currentLanguage->flag_icon,
                'flag_display' => $currentLanguage->getFlagDisplay(),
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
                    'account_status' => Schema::hasColumn('users', 'account_status')
                        ? $request->user()->account_status
                        : AccountStatus::Approved->value,
                    'suspended_content_visibility' => Schema::hasColumn('users', 'suspended_content_visibility')
                        ? $request->user()->suspended_content_visibility
                        : null,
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
            'unreadChatCount' => $request->user() && $isAdmin && Schema::hasTable('chat_messages')
                ? ChatMessage::where('sender_type', 'user')
                    ->where('is_read', false)
                    ->count()
                : 0,
            'pendingCommentsCount' => $request->user() && $isAdmin && Schema::hasTable('comments')
                ? Comment::pending()->count()
                : 0,
            'pendingUsersCount' => $request->user() && $isAdmin && Schema::hasColumn('users', 'account_status')
                ? User::where('account_status', AccountStatus::Pending->value)->count()
                : 0,
            'accountStatuses' => AccountStatus::toSelectOptions(),
            'suspendedContentVisibilities' => SuspendedContentVisibility::toSelectOptions(),
            'defaultSuspendedContentVisibility' => app(UserContentVisibilityService::class)->defaultVisibility()->value,
        ];
    }
}
