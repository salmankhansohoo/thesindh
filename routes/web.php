<?php

use Inertia\Inertia;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\TagController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\Admin\FontController;
use App\Http\Controllers\Admin\TeamController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\LanguageController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\CmsSettingController;
use App\Http\Controllers\Admin\CmsRoleController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Appearance\MenusController;
use App\Http\Controllers\Frontend\WelcomeController;
use App\Http\Controllers\Admin\TranslationController;
use App\Http\Controllers\Appearance\ThemesController;
use App\Http\Controllers\Admin\LanguageFileController;
use App\Http\Controllers\Admin\GlobalSettingController;
use App\Http\Controllers\Admin\NavigationItemController;
use App\Http\Controllers\Admin\NavigationMenuController;
use App\Http\Controllers\Appearance\MenuItemsController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MediaSettingsController;
use App\Http\Controllers\Admin\AdminBackupController;
use App\Http\Controllers\Admin\AdminLoginHistoryController;
use App\Http\Controllers\Admin\AdminAuditController;
use App\Http\Controllers\Admin\AdminSettingController;
use App\Http\Controllers\Admin\AdminPersonalisationController;
use App\Http\Controllers\Settings\GeneralSettingsController;
use App\Http\Controllers\Admin\ContentTypeController;
use App\Http\Controllers\Admin\DynamicContentController;
use App\Http\Controllers\Api\IconController;

// Route::get('/', [WelcomeController::class, 'index'])->name('home');
// Public routes will be registered dynamically by DynamicRouteServiceProvider
// The home route and content routes are handled there

// Debug route to check language status
Route::get('/debug-lang', function () {
    $translationService = app(\App\Services\TranslationService::class);

    return response()->json([
        'session_locale' => session('locale'),
        'app_locale' => app()->getLocale(),
        'current_language' => $translationService->getCurrentLanguage(),
        'default_language' => $translationService->getDefaultLanguage(),
        'is_rtl' => $translationService->isRtl(),
        'direction' => $translationService->getDirection(),
        'all_languages' => $translationService->getLanguages(),
    ]);
});

// Test route to clear session and check fresh state
Route::get('/test-fresh', function () {
    session()->flush();
    return redirect('/debug-lang');
});

Route::middleware(['auth', 'verified'])->prefix('admin')->name('admin.')->group(function () {

    Route::middleware(['permission:access-admin'])->group(function () {
        Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

        // Content Management System
        Route::get('content-types/navigation', [ContentTypeController::class, 'navigation'])->name('content-types.navigation');
        Route::post('/content-types/{contentType}/update-status', [ContentTypeController::class, 'updateStatus'])->name('content-types.update-status');
        Route::post('/content-types/{contentType}/update-order', [ContentTypeController::class, 'updateOrder'])->name('content-types.update-order');
        Route::post('/content-types/{contentType}/update-visibility', [ContentTypeController::class, 'updateVisibility'])->name('content-types.update-visibility');
        Route::post('/content-types/bulk-action', [ContentTypeController::class, 'bulkAction'])->name('content-types.bulk-action');
        Route::post('content-types/{id}/restore', [ContentTypeController::class, 'restoreById'])->name('content-types.restore');
        Route::delete('content-types/{id}/force-delete', [ContentTypeController::class, 'forceDeleteById'])->name('content-types.forceDelete');
        Route::patch('content-types/{contentType}/toggle-published', [ContentTypeController::class, 'togglePublished'])->name('content-types.togglePublished');
        Route::post('content-types/{id}/duplicate', [ContentTypeController::class, 'duplicate'])->name('content-types.duplicate');
        Route::resource('content-types', ContentTypeController::class);

        // Dynamic Content Entries
        Route::prefix('content/{contentType}')->name('dynamic-content.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\DynamicContentController::class, 'index'])->name('index');
            Route::get('create', [App\Http\Controllers\Admin\DynamicContentController::class, 'create'])->name('create');
            Route::post('/', [App\Http\Controllers\Admin\DynamicContentController::class, 'store'])->name('store');
            Route::get('{id}', [App\Http\Controllers\Admin\DynamicContentController::class, 'show'])->name('show');
            Route::get('{id}/edit', [App\Http\Controllers\Admin\DynamicContentController::class, 'edit'])->name('edit');
            Route::put('{id}', [App\Http\Controllers\Admin\DynamicContentController::class, 'update'])->name('update');
            Route::delete('{id}', [App\Http\Controllers\Admin\DynamicContentController::class, 'destroy'])->name('destroy');
            Route::patch('{id}/toggle-published', [App\Http\Controllers\Admin\DynamicContentController::class, 'togglePublished'])->name('togglePublished');
            Route::post('bulk-action', [App\Http\Controllers\Admin\DynamicContentController::class, 'bulkAction'])->name('bulkAction');
            Route::post('{id}/restore', [App\Http\Controllers\Admin\DynamicContentController::class, 'restore'])->name('restore');
            Route::post('{id}/pagebuilder', [App\Http\Controllers\Admin\DynamicContentController::class, 'savePageBuilder'])->name('pagebuilder');
        });

        // Page Builder Content Entries
        Route::prefix('pagebuilder-content/{contentType}')->name('pagebuilder-content.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'index'])->name('index');
            Route::get('create', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'create'])->name('create');
            Route::post('/', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'store'])->name('store');
            Route::get('{id}', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'show'])->name('show');
            Route::get('{id}/edit', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'edit'])->name('edit');
            Route::put('{id}', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'update'])->name('update');
            Route::delete('{id}', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'destroy'])->name('destroy');
            Route::patch('{id}/toggle-published', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'togglePublished'])->name('togglePublished');
            Route::post('bulk-action', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'bulkAction'])->name('bulkAction');
            Route::post('{id}/restore', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'restore'])->name('restore');
            Route::post('{id}/duplicate', [App\Http\Controllers\Admin\PageBuilderContentController::class, 'duplicate'])->name('duplicate');
        });

        // CMS Roles Management
        Route::prefix('cms-roles')->name('cms-roles.')->group(function () {
            Route::get('/', [CmsRoleController::class, 'index'])->name('index');
            Route::get('create', [CmsRoleController::class, 'create'])->name('create');
            Route::post('/', [CmsRoleController::class, 'store'])->name('store');
            Route::get('{cmsRole}', [CmsRoleController::class, 'show'])->name('show');
            Route::get('{cmsRole}/edit', [CmsRoleController::class, 'edit'])->name('edit');
            Route::post('admin/content-types/{contentType}/update-status', [ContentTypeController::class, 'updateStatus'])->name('content-types.update-status');
            Route::put('{cmsRole}', [CmsRoleController::class, 'update'])->name('update');
            Route::delete('{cmsRole}', [CmsRoleController::class, 'destroy'])->name('destroy');
            Route::post('{cmsRole}/assign-user', [CmsRoleController::class, 'assignUser'])->name('assign-user');
            Route::delete('{cmsRole}/remove-user/{user}', [CmsRoleController::class, 'removeUser'])->name('remove-user');
        });

        // Settings - requires settings permissions
        Route::get('settings', [GlobalSettingController::class, 'index'])->name('settings.index');
        Route::post('settings', [GlobalSettingController::class, 'store'])->name('settings.store');

        // Settings modules
        Route::prefix('settings')->name('settings.')->group(function () {
            Route::get('security', [App\Http\Controllers\Admin\AdminSettingController::class, 'security'])->name('security');
            Route::post('security', [App\Http\Controllers\Admin\AdminSettingController::class, 'updateSecurity'])->name('security.update');
            Route::get('login-history', [App\Http\Controllers\Admin\AdminLoginHistoryController::class, 'index'])->name('login-history');
            Route::get('audit-logs', [App\Http\Controllers\Admin\AdminAuditController::class, 'index'])->name('audit-logs');
            Route::get('personalisation', [App\Http\Controllers\Admin\AdminPersonalisationController::class, 'index'])->name('personalisation');
            Route::post('personalisation', [App\Http\Controllers\Admin\AdminPersonalisationController::class, 'store'])->name('personalisation.store');
            Route::post('personalisation/upload', [App\Http\Controllers\Admin\AdminPersonalisationController::class, 'upload'])->name('personalisation.upload');
        });

        // Backup routes
        Route::prefix('backup')->name('backup.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\AdminBackupController::class, 'index'])->name('index');
            Route::post('create', [App\Http\Controllers\Admin\AdminBackupController::class, 'create'])->name('create');
            Route::get('download/{file}', [App\Http\Controllers\Admin\AdminBackupController::class, 'download'])->name('download');
            Route::delete('delete/{file}', [App\Http\Controllers\Admin\AdminBackupController::class, 'delete'])->name('delete');
        });

        // Font Settings
        Route::get('settings/fonts', [GlobalSettingController::class, 'fontSettings'])->name('settings.fonts');
        Route::patch('settings/fonts', [GlobalSettingController::class, 'updateFontSettings'])->name('settings.fonts.update');
        Route::get('api/fonts', [GlobalSettingController::class, 'getAvailableFonts'])->name('api.fonts');

        // URL Structure Settings
        Route::get('settings/url-structure', [GlobalSettingController::class, 'urlStructureSettings'])->name('settings.url-structure');
        Route::patch('settings/url-structure', [GlobalSettingController::class, 'updateUrlStructureSettings'])->name('settings.url-structure.update');
    });

    // Content Management - specific permissions for each resource
    Route::group([], function () {
        // Pages
        Route::patch('pages/{page}/update-status', [PageController::class, 'updateStatus'])->name('pages.update-status');
        Route::get('pages-trash', [PageController::class, 'trash'])->name('pages.trash');
        Route::post('bulk-action', [\App\Http\Controllers\PageController::class, 'bulkAction'])->name('pages.bulk-action');
        Route::post('{id}/restore', [\App\Http\Controllers\PageController::class, 'restore'])->name('pages.restore');
        Route::post('{id}/publish', [\App\Http\Controllers\PageController::class, 'publish'])->name('pages.publish');
        Route::post('{id}/draft', [\App\Http\Controllers\PageController::class, 'draft'])->name('pages.draft');
        Route::delete('force-delete/{id}', [\App\Http\Controllers\PageController::class, 'forceDelete'])->name('pages.forceDelete');
        Route::post('pages/{page}/duplicate', [PageController::class, 'duplicate'])->name('pages.duplicate');
        Route::post('pages/{page}/pagebuilder', [PageController::class, 'savePageBuilder'])->name('pages.pagebuilder');
        Route::resource('pages', PageController::class);

        // Posts
        Route::patch('posts/{id}/update-status', [PostController::class, 'updateStatus'])->name('posts.update-status');
        Route::post('posts/bulk-action', [PostController::class, 'bulkAction'])->name('posts.bulk-action');
        Route::post('posts/{id}/restore', [PostController::class, 'restore'])->name('posts.restore');
        Route::post('posts/{id}/publish', [PostController::class, 'publish'])->name('posts.publish');
        Route::post('posts/{id}/draft', [PostController::class, 'draft'])->name('posts.draft');
        Route::delete('posts/force-delete/{id}', [PostController::class, 'forceDelete'])->name('posts.forceDelete');
        Route::post('posts/{id}/duplicate', [PostController::class, 'duplicate'])->name('posts.duplicate');
        Route::post('posts/{id}/pagebuilder', [PostController::class, 'savePageBuilder'])->name('posts.pagebuilder');
        Route::resource('posts', PostController::class);

        // Categories
        Route::resource('categories', CategoryController::class)->except(['show']);
        Route::get('categories/{category}', [CategoryController::class, 'show'])->name('categories.show');

        // Tags
        Route::resource('tags', TagController::class)->except(['show']);
        Route::get('tags/{tag}', [TagController::class, 'show'])->name('tags.show');

        // Media Library
        Route::resource('media', MediaController::class)->except(['create', 'edit']);
        Route::post('media/folder', [MediaController::class, 'storeFolder'])->name('media.storeFolder');
        Route::patch('media/folder/{media_folder}', [MediaController::class, 'updateFolder'])->name('media.updateFolder');
        Route::delete('media/folder/{media_folder}', [MediaController::class, 'deleteFolder'])->name('media.deleteFolder');

        // Media Settings
        Route::prefix('media-settings')->name('media-settings.')->group(function () {
            Route::get('/', [MediaSettingsController::class, 'index'])->name('index');
            Route::put('/', [MediaSettingsController::class, 'update'])->name('update');
        });

        // Font Management
        Route::resource('fonts', FontController::class);
        Route::post('fonts/scan-local', [FontController::class, 'scanLocal'])->name('fonts.scanLocal');
        Route::post('fonts/{font}/convert', [FontController::class, 'convert'])->name('fonts.convert');
        Route::get('fonts/{font}/conversion-status', [FontController::class, 'conversionStatus'])->name('fonts.conversionStatus');
        Route::get('fonts/conversion-capabilities', [FontController::class, 'conversionCapabilities'])->name('fonts.conversionCapabilities');
        Route::post('fonts/bulk-convert', [FontController::class, 'bulkConvert'])->name('fonts.bulkConvert');
        Route::get('fonts/generate-css', [FontController::class, 'generateCss'])->name('fonts.generateCss');
        Route::patch('fonts/update-order', [FontController::class, 'updateOrder'])->name('fonts.updateOrder');
    });

    // Moved routes for auth protection
    Route::post('dynamic-content/{contentType}/{id}/duplicate', [DynamicContentController::class, 'duplicate'])->name('dynamic-content.duplicate');
    Route::get('dashboard/monthly-stats', [DashboardController::class, 'getMonthlyStats'])->name('dashboard.monthly-stats');

    // Appearance Management - requires settings permissions
    Route::prefix('menus')->name('menus.')->group(function () {
        Route::get('/', [MenusController::class, 'index'])->name('index');
        Route::post('/', [MenusController::class, 'store'])->name('store');
        Route::put('{menu}', [MenusController::class, 'update'])->name('update');
        Route::delete('{menu}', [MenusController::class, 'destroy'])->name('destroy');
        Route::put('{menu}/update-menu-fields', [MenusController::class, 'updateMenuFields'])->name('updateMenuFields');

        // Menu Items CRUD
        Route::post('{menu}/items', [MenuItemsController::class, 'addItem'])->name('items.store');
        Route::put('items/{item}', [MenuItemsController::class, 'updateItem'])->name('items.update');
        Route::delete('items/{item}', [MenuItemsController::class, 'destroyItem'])->name('items.destroy');
        Route::put('items/{item}/update-fields', [MenuItemsController::class, 'updateItemFields'])->name('items.updateFields');
        Route::put('{menu}/items/update-sequence', [MenuItemsController::class, 'updateSequence'])->name('items.updateSequence');
    });

    // Appearance routes with prefix
    Route::prefix('appearance')->name('appearance.')->group(function () {
        Route::get('themes', [ThemesController::class, 'index'])->name('themes');
        Route::get('menus', [MenusController::class, 'index'])->name('menus');
    });

    // User, Role and Permission Management - specific permissions for each
    Route::group([], function () {
        // User Management routes
        Route::resource('users', UserController::class);
        Route::post('users/{user}/assign-role', [UserController::class, 'assignRole'])->name('users.assignRole');
        Route::delete('users/{user}/remove-role', [UserController::class, 'removeRole'])->name('users.removeRole');
        Route::post('users/{user}/grant-permission', [UserController::class, 'grantPermission'])->name('users.grantPermission');
        Route::delete('users/{user}/revoke-permission', [UserController::class, 'revokePermission'])->name('users.revokePermission');
        Route::post('users/{user}/deny-permission', [UserController::class, 'denyPermission'])->name('users.denyPermission');

        // Role Management routes
        Route::resource('roles', CmsRoleController::class);
        Route::get('api/roles', [CmsRoleController::class, 'getRoles'])->name('api.roles');

        // Permission Management routes
        Route::resource('permissions', PermissionController::class);
        Route::get('api/permissions', [PermissionController::class, 'getPermissions'])->name('api.permissions');
        Route::put('permissions/update-order', [PermissionController::class, 'updateOrder'])->name('permissions.updateOrder');

        // Team Management routes
        Route::resource('teams', TeamController::class);
        Route::post('teams/{team}/add-member', [TeamController::class, 'addMember'])->name('teams.addMember');
        Route::delete('teams/{team}/remove-member', [TeamController::class, 'removeMember'])->name('teams.removeMember');
        Route::get('teams/{team}/members', [TeamController::class, 'getMembers'])->name('teams.getMembers');
        Route::get('api/teams', [TeamController::class, 'getTeams'])->name('api.teams');
    });

    // Language Management - requires specific permissions
    Route::group([], function () {
        // Language CRUD routes
        Route::resource('languages', LanguageController::class);
        Route::post('languages/{language}/toggle-status', [LanguageController::class, 'toggleStatus'])->name('languages.toggleStatus');
        Route::post('languages/{language}/set-default', [LanguageController::class, 'setDefault'])->name('languages.setDefault');
        Route::post('languages/{language}/set-admin-default', [LanguageController::class, 'setAdminDefault'])->name('languages.setAdminDefault');
        Route::post('languages/{language}/set-frontend-default', [LanguageController::class, 'setFrontendDefault'])->name('languages.setFrontendDefault');
        Route::post('languages/{language}/toggle-admin-status', [LanguageController::class, 'toggleAdminStatus'])->name('languages.toggleAdminStatus');
        Route::post('languages/{language}/toggle-frontend-status', [LanguageController::class, 'toggleFrontendStatus'])->name('languages.toggleFrontendStatus');
        Route::put('languages/update-order', [LanguageController::class, 'updateOrder'])->name('languages.updateOrder');
        Route::get('api/languages', [LanguageController::class, 'getLanguages'])->name('api.languages');

        // Language Font Settings routes
        Route::get('languages/font-settings', [LanguageController::class, 'fontSettings'])->name('languages.font-settings');
        Route::put('languages/{language}/font-settings', [LanguageController::class, 'updateFontSettings'])->name('languages.font-settings.update');

        // Translation Management routes
        Route::get('translations', [TranslationController::class, 'index'])->name('translations.index');
        Route::get('translations/{model_type}', [TranslationController::class, 'modelTranslations'])->name('translations.model');
        Route::get('translations/{model_type}/{model_id}', [TranslationController::class, 'show'])->name('translations.show');
        Route::post('translations/{model_type}/{model_id}', [TranslationController::class, 'store'])->name('translations.store');
        Route::put('translations/{model_type}/{model_id}/{language}', [TranslationController::class, 'update'])->name('translations.update');
        Route::delete('translations/{model_type}/{model_id}/{language}', [TranslationController::class, 'destroy'])->name('translations.destroy');
        Route::post('translations/{model_type}/{model_id}/copy', [TranslationController::class, 'copyTranslation'])->name('translations.copy');
        Route::post('translations/{model_type}/bulk-update', [TranslationController::class, 'bulkUpdate'])->name('translations.bulkUpdate');
        Route::get('translations/{model_type}/progress', [TranslationController::class, 'getProgress'])->name('translations.progress');

        // Language Files Management routes
        Route::get('language-files', [LanguageFileController::class, 'index'])->name('language-files.index');
        Route::get('language-files/create', [LanguageFileController::class, 'create'])->name('language-files.create');
        Route::post('language-files', [LanguageFileController::class, 'store'])->name('language-files.store');
        Route::get('language-files/{language}/{type}/{filename?}', [LanguageFileController::class, 'edit'])->name('language-files.edit');
        Route::put('language-files/{language}/{type}', [LanguageFileController::class, 'update'])->name('language-files.update');
        Route::delete('language-files/{language}/{type}/{filename?}', [LanguageFileController::class, 'destroy'])->name('language-files.destroy');
        Route::post('language-files/sync-keys', [LanguageFileController::class, 'syncKeys'])->name('language-files.sync-keys');
    });

    // Pagebuilder routes
    require __DIR__.'/pagebuilder.php';
});

// Public routes for font CSS
Route::get('fonts.css', [GlobalSettingController::class, 'getFontCss'])->name('fonts.css');

Route::middleware(['auth', 'verified'])->prefix('admin')->name('admin.')->group(function () {
    // ...existing admin routes...
});

// General Settings
Route::middleware(['web', 'auth', 'can:view-settings'])->prefix('admin/settings')->name('admin.settings.')->group(function () {
    Route::get('/general', [GeneralSettingsController::class, 'index'])->name('general');
    Route::post('/general/pagebuilder', [GeneralSettingsController::class, 'updatePageBuilder'])->name('general.pagebuilder');
    Route::get('/general/content-types-pagebuilder', [\App\Http\Controllers\Settings\GeneralSettingsController::class, 'contentTypePageBuilderSettings'])->name('general.content-types-pagebuilder');
    Route::post('/general/content-types-pagebuilder/{id}', [\App\Http\Controllers\Settings\GeneralSettingsController::class, 'updateContentTypePageBuilder'])->name('general.content-types-pagebuilder.update');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

// Test route
Route::get('/test', function () {
    return response()->json(['message' => 'Web routes are working']);
});

