<?php

use App\Http\Controllers\Admin\AdminAuditController;
use App\Http\Controllers\Admin\LogCleanupController;
use App\Http\Controllers\Admin\AdminBackupController;
use App\Http\Controllers\Admin\AdminChatController;
use App\Http\Controllers\Admin\CommentController;
use App\Http\Controllers\Admin\AdminLoginHistoryController;
use App\Http\Controllers\Admin\AdminPersonalisationController;
use App\Http\Controllers\Admin\AdminSettingController;
use App\Http\Controllers\Admin\CmsRoleController;
use App\Http\Controllers\Admin\ContentManagerController;
use App\Http\Controllers\Admin\ContentTypeController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FontController;
use App\Http\Controllers\Admin\GlobalSettingController;
use App\Http\Controllers\Admin\LanguageController;
use App\Http\Controllers\Admin\LanguageFileController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MediaSettingsController;
use App\Http\Controllers\Admin\PageBuilderContentController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\SystemSettingsController;
use App\Http\Controllers\Admin\SystemUpdateController;
use App\Http\Controllers\Admin\TeamController;
use App\Http\Controllers\Admin\TemplateController;
use App\Http\Controllers\Admin\TranslationController;
use App\Http\Controllers\Admin\AITranslationController;
use App\Http\Controllers\Admin\AIProviderSettingsController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Appearance\MenuItemsController;
use App\Http\Controllers\Appearance\MenusController;
use App\Http\Controllers\Appearance\ThemesController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\Frontend\FrontendController;
use App\Http\Controllers\Frontend\RobotsController;
use App\Http\Controllers\Frontend\SitemapController;
use App\Http\Controllers\Auth\PendingAccountController;
use App\Http\Controllers\Frontend\ComingSoonPasswordController;
use App\Http\Controllers\ProtectedStorageController;
use App\Http\Controllers\PublicMediaController;
use App\Http\Controllers\Settings\GeneralSettingsController;
// Public Routes
use App\Http\Controllers\TagController;
use App\Services\TranslationService;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

// Ensure favicon is always served with a 200 response (workaround for some server configs
// that return a 404 status even when the file exists).
Route::get('/favicon.ico', function () {
    $path = public_path('favicon.ico');

    if (file_exists($path)) {
        return response()->file($path, ['Content-Type' => 'image/x-icon']);
    }

    abort(404);
});

// Alternate favicon path served by the application to ensure a 200 response
Route::get('/app-favicon.ico', function () {
    $path = public_path('favicon.ico');

    if (file_exists($path)) {
        return response()->file($path, ['Content-Type' => 'image/x-icon']);
    }

    abort(404);
});

// Legacy redirect for old media URLs
Route::get('/storage/media/{path}', [PublicMediaController::class, 'redirectFromStorage'])
    ->where('path', '.*')
    ->name('media.storage-redirect');

// Protected storage delivery (fonts/branding public; uploads/media require auth or signature)
Route::get('/storage/{path}', [ProtectedStorageController::class, 'show'])
    ->where('path', '.*')
    ->name('storage.protected');

// Public media files (masked URLs without /storage/)
Route::get('/media/{path}', [PublicMediaController::class, 'show'])
    ->where('path', '.*')
    ->name('media.public');

Route::get('/', [FrontendController::class, 'home'])->name('home');
Route::get('/history', [FrontendController::class, 'history'])->name('public.history');
Route::get('/culture', [FrontendController::class, 'culture'])->name('public.culture');
Route::get('/geography', [FrontendController::class, 'geography'])->name('public.geography');
Route::get('/{collection}/{identifier}', [FrontendController::class, 'publicCollectionEntry'])
    ->whereIn('collection', ['history', 'culture', 'geography'])
    ->name('public.collection.show');
Route::get('/posts', [FrontendController::class, 'blogs'])->name('public.blogs.index');
Route::get('/posts/{slug}', [FrontendController::class, 'blogShow'])->name('public.blogs.show');

// Sitemaps
Route::get('/robots.txt', RobotsController::class)->name('robots');
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap.index');
Route::get('/news-sitemap.xml', [SitemapController::class, 'news'])->name('sitemap.news');

// Authors
Route::get('/author/{slug}', [FrontendController::class, 'authorShow'])->name('public.author.show');

// Dynamic content routes will be registered by DynamicRouteServiceProvider if needed

if (app()->environment('local')) {
    // Debug route to check language status (local only)
    Route::get('/debug-lang', function () {
        $translationService = app(TranslationService::class);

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

    // Test route to clear session and check fresh state (local only)
    Route::get('/test-fresh', function () {
        session()->flush();

        return redirect('/debug-lang');
    });
}

// Broadcasting authentication route (must be before auth middleware)
Route::post('/broadcasting/auth', function () {
    return Broadcast::auth(request());
})->middleware(['web']);

// Redirect base admin route to dashboard where auth will take over
Route::redirect('/admin', '/admin/dashboard');

Route::middleware(['auth'])->group(function () {
    Route::get('/account/pending', [PendingAccountController::class, 'pending'])->name('account.pending');
    Route::get('/account/rejected', [PendingAccountController::class, 'rejected'])->name('account.rejected');
    Route::get('/account/suspended', [PendingAccountController::class, 'suspended'])->name('account.suspended');
});

Route::middleware(['auth', 'verified', 'account.approved'])->prefix('admin')->name('admin.')->group(function () {

    Route::middleware(['permission:access-admin'])->group(function () {
        Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

        // Content Management System
        Route::get('content-types/navigation', [ContentTypeController::class, 'navigation'])->name('content-types.navigation');
        Route::get('content-types/sidebar-list', [ContentTypeController::class, 'sidebarList'])->name('content-types.sidebar-list');

        Route::middleware(['permission:content_types.manage'])->group(function () {
        Route::get('content-types/{id}/layout/edit', [ContentTypeController::class, 'editLayout'])->name('content-types.layout.edit');
        Route::put('content-types/{id}/layout/update', [ContentTypeController::class, 'updateLayout'])->name('content-types.layout.update');
        Route::post('/content-types/{contentType}/update-status', [ContentTypeController::class, 'updateStatus'])->name('content-types.update-status');
        Route::post('/content-types/{contentType}/update-order', [ContentTypeController::class, 'updateOrder'])->name('content-types.update-order');
        Route::post('/content-types/{contentType}/update-visibility', [ContentTypeController::class, 'updateVisibility'])->name('content-types.update-visibility');
        Route::post('/content-types/bulk-action', [ContentTypeController::class, 'bulkAction'])->name('content-types.bulk-action');

        Route::patch('content-types/{contentType}/toggle-published', [ContentTypeController::class, 'togglePublished'])->name('content-types.togglePublished');
        Route::post('content-types/{id}/duplicate', [ContentTypeController::class, 'duplicate'])->name('content-types.duplicate');
        Route::get('content-types/{id}/export', [ContentTypeController::class, 'export'])->name('content-types.export');
        Route::post('content-types/import', [ContentTypeController::class, 'import'])->name('content-types.import');
        Route::get('content-types/api::{api_id}', [ContentTypeController::class, 'index'])->name('content-types.api');
        Route::patch('content-types/{id}/fields', [ContentTypeController::class, 'updateFields'])->name('content-types.update-fields');
        Route::get('content-types/api::{api_id}/configurations/edit', [ContentTypeController::class, 'configurationsEdit'])->name('content-types.configurations.edit');
        Route::put('content-types/api::{api_id}/configurations/update', [ContentTypeController::class, 'configurationsUpdate'])->name('content-types.configurations.update');
        Route::resource('content-types', ContentTypeController::class);
        });

        Route::middleware(['permission:content.view', 'content-type.allocated'])->group(function () {
        // Content Manager main index route (no contentType parameter)
        Route::get('content-manager', [ContentManagerController::class, 'index'])->name('content-manager.index');
        // Add content manager API route
        Route::get('content-manager/sidebar-data', [ContentManagerController::class, 'sidebarData'])->name('content-manager.sidebar-data');

        // Content Manager - Collection Types (with data table)
        Route::get('content-manager/collection/api::{api_id}', [ContentManagerController::class, 'collectionIndex'])->name('content-manager.collection.index');

        // Taxonomy Management Routes (Must be above generic {id} routes)
        Route::get('content-manager/collection/api::{contentType}/categories', [ContentManagerController::class, 'categories'])->name('content-manager.categories.index');
        Route::get('content-manager/collection/api::{contentType}/categories/create', [ContentManagerController::class, 'createCategory'])->name('content-manager.categories.create');
        Route::post('content-manager/collection/api::{contentType}/categories', [ContentManagerController::class, 'storeCategory'])->name('content-manager.categories.store');
        Route::get('content-manager/collection/api::{contentType}/categories/{category}/edit', [ContentManagerController::class, 'editCategory'])->name('content-manager.categories.edit');
        Route::put('content-manager/collection/api::{contentType}/categories/{category}', [ContentManagerController::class, 'updateCategory'])->name('content-manager.categories.update');
        Route::delete('content-manager/collection/api::{contentType}/categories/{category}', [ContentManagerController::class, 'destroyCategory'])->name('content-manager.categories.destroy');

        Route::get('content-manager/collection/api::{contentType}/tags', [ContentManagerController::class, 'tags'])->name('content-manager.tags.index');
        Route::get('content-manager/collection/api::{contentType}/tags/create', [ContentManagerController::class, 'createTag'])->name('content-manager.tags.create');
        Route::post('content-manager/collection/api::{contentType}/tags', [ContentManagerController::class, 'storeTag'])->name('content-manager.tags.store');
        Route::get('content-manager/collection/api::{contentType}/tags/{tag}/edit', [ContentManagerController::class, 'editTag'])->name('content-manager.tags.edit');
        Route::put('content-manager/collection/api::{contentType}/tags/{tag}', [ContentManagerController::class, 'updateTag'])->name('content-manager.tags.update');
        Route::delete('content-manager/collection/api::{contentType}/tags/{tag}', [ContentManagerController::class, 'destroyTag'])->name('content-manager.tags.destroy');

        Route::get('content-manager/collection/api::{api_id}/create', [ContentManagerController::class, 'collectionCreate'])->name('content-manager.collection.create');
        Route::post('content-manager/collection/api::{api_id}/quick-create', [ContentManagerController::class, 'collectionQuickStore'])->name('content-manager.collection.quick-create');
        Route::post('content-manager/collection/api::{api_id}', [ContentManagerController::class, 'collectionStore'])->name('content-manager.collection.store');
        Route::get('content-manager/collection/api::{api_id}/{id}', [ContentManagerController::class, 'collectionShow'])->name('content-manager.collection.show');
        Route::get('content-manager/collection/api::{api_id}/{id}/edit', [ContentManagerController::class, 'collectionEdit'])->name('content-manager.collection.edit');
        Route::put('content-manager/collection/api::{api_id}/{id}', [ContentManagerController::class, 'collectionUpdate'])->name('content-manager.collection.update');
        Route::delete('content-manager/collection/api::{api_id}/{id}', [ContentManagerController::class, 'collectionDestroy'])->name('content-manager.collection.destroy');
        Route::patch('content-manager/collection/api::{api_id}/{id}/toggle-published', [ContentManagerController::class, 'collectionTogglePublished'])->name('content-manager.collection.toggle-published');
        Route::patch('content-manager/collection/api::{api_id}/{id}/toggle-featured', [ContentManagerController::class, 'collectionToggleFeatured'])->name('content-manager.collection.toggle-featured');
        Route::patch('content-manager/collection/api::{api_id}/frontend-comments', [ContentManagerController::class, 'collectionPatchAllowComments'])->name('content-manager.collection.frontend-comments');
        Route::post('content-manager/collection/api::{api_id}/bulk-action', [ContentManagerController::class, 'collectionBulkAction'])->name('content-manager.collection.bulk-action');
        Route::post('content-manager/collection/api::{api_id}/{id}/restore', [ContentManagerController::class, 'collectionRestore'])->name('content-manager.collection.restore');
        Route::post('content-manager/collection/api::{api_id}/{id}/transition', [ContentManagerController::class, 'collectionTransition'])->name('content-manager.collection.transition');
        Route::get('content-manager/collection/api::{api_id}/{id}/revisions/{revision}/compare', [ContentManagerController::class, 'collectionRevisionCompare'])->name('content-manager.collection.revisions.compare');
        Route::post('content-manager/collection/api::{api_id}/{id}/revisions/{revision}/restore', [ContentManagerController::class, 'collectionRevisionRestore'])->name('content-manager.collection.revisions.restore');
        Route::post('content-manager/collection/api::{api_id}/{id}/duplicate', [ContentManagerController::class, 'collectionDuplicate'])->name('content-manager.collection.duplicate');

        // Preview route for content manager entries (maintains admin session)
        Route::get('content-manager/preview/{api_id}/{slug}', [ContentManagerController::class, 'preview'])->name('content-manager.preview');

        // // Preview route for single content types (no slug required)
        // Route::get('content-manager/single/preview/api::{api_id}', [ContentManagerController::class, 'singlePreview'])->name('content-manager.single.preview');

        // Content Manager - Single Types (with form)
        Route::get('content-manager/single/api::{api_id}', [ContentManagerController::class, 'singleIndex'])->name('content-manager.single.index');
        Route::put('content-manager/single/api::{api_id}', [ContentManagerController::class, 'singleUpdate'])->name('content-manager.single.update');

        // Page Builder Content Entries
        Route::prefix('pagebuilder-content/{contentType}')->name('pagebuilder-content.')->group(function () {
            Route::get('/', [PageBuilderContentController::class, 'index'])->name('index');
            Route::get('create', [PageBuilderContentController::class, 'create'])->name('create');
            Route::post('/', [PageBuilderContentController::class, 'store'])->name('store');
            Route::get('{id}', [PageBuilderContentController::class, 'show'])->name('show');
            Route::get('{id}/edit', [PageBuilderContentController::class, 'edit'])->name('edit');
            Route::put('{id}', [PageBuilderContentController::class, 'update'])->name('update');
            Route::delete('{id}', [PageBuilderContentController::class, 'destroy'])->name('destroy');
            Route::patch('{id}/toggle-published', [PageBuilderContentController::class, 'togglePublished'])->name('togglePublished');
            Route::post('bulk-action', [PageBuilderContentController::class, 'bulkAction'])->name('bulkAction');
            Route::post('{id}/restore', [PageBuilderContentController::class, 'restore'])->name('restore');
            Route::post('{id}/duplicate', [PageBuilderContentController::class, 'duplicate'])->name('duplicate');
        }
        );
        });

        // CMS Roles Management
        Route::prefix('cms-roles')->name('cms-roles.')->middleware(['permission:roles.view|roles.manage'])->group(function () {
            Route::get('/', [CmsRoleController::class, 'index'])->name('index');
            Route::get('create', [CmsRoleController::class, 'create'])->name('create')->middleware('permission:roles.manage');
            Route::post('/', [CmsRoleController::class, 'store'])->name('store')->middleware('permission:roles.manage');
            Route::get('{cmsRole}', [CmsRoleController::class, 'show'])->name('show');
            Route::get('{cmsRole}/edit', [CmsRoleController::class, 'edit'])->name('edit')->middleware('permission:roles.manage');
            Route::put('{cmsRole}', [CmsRoleController::class, 'update'])->name('update')->middleware('permission:roles.manage');
            Route::delete('{cmsRole}', [CmsRoleController::class, 'destroy'])->name('destroy')->middleware('permission:roles.manage');
            Route::post('{cmsRole}/assign-user', [CmsRoleController::class, 'assignUsers'])->name('assign-user')->middleware('permission:users.manage|roles.manage');
            Route::delete('{cmsRole}/remove-user/{user}', [CmsRoleController::class, 'removeUser'])->name('remove-user')->middleware('permission:users.manage|roles.manage');
        }
        );

        // Settings - requires settings permissions
        Route::get('settings', [GlobalSettingController::class, 'index'])->name('settings.index');
        Route::post('settings', [GlobalSettingController::class, 'store'])->name('settings.store');

        // Settings modules
        Route::prefix('settings')->name('settings.')->group(function () {
            // Integrations and system: settings that used to need a .env edit (Super Admin; the
            // permission is checked before the password prompt).
            Route::middleware('permission:system.manage')->group(function () {
                Route::get('system', [SystemSettingsController::class, 'index'])->name('system')->middleware('password.confirm');
                Route::put('system', [SystemSettingsController::class, 'update'])->name('system.update');
                Route::post('system/import', [SystemSettingsController::class, 'import'])->name('system.import');
            });
            Route::get('security', [AdminSettingController::class, 'security'])->name('security');
            Route::post('security', [AdminSettingController::class, 'updateSecurity'])->name('security.update');
            Route::get('login-history', [AdminLoginHistoryController::class, 'index'])->name('login-history');
            Route::get('audit-logs', [AdminAuditController::class, 'index'])->name('audit-logs');
            // Super Admin clean-up of audit, login and AI activity logs (log: audit, login, ai)
            Route::delete('logs/{log}', [LogCleanupController::class, 'purge'])->name('logs.purge');
            Route::delete('logs/{log}/{id}', [LogCleanupController::class, 'destroy'])->whereNumber('id')->name('logs.destroy');
            Route::get('personalisation', [AdminPersonalisationController::class, 'index'])->name('personalisation');
            Route::post('personalisation', [AdminPersonalisationController::class, 'store'])->name('personalisation.store');
            Route::post('personalisation/upload', [AdminPersonalisationController::class, 'upload'])->name('personalisation.upload');
        }
        );

        // Backup routes
        Route::prefix('backup')->name('backup.')->group(function () {
            Route::get('/', [AdminBackupController::class, 'index'])->name('index');
            Route::post('create', [AdminBackupController::class, 'createBackup'])->name('create');
            Route::post('destinations', [AdminBackupController::class, 'saveDestinations'])->name('destinations');
            Route::get('download/{file}', [AdminBackupController::class, 'download'])->name('download');
            Route::delete('delete/{file}', [AdminBackupController::class, 'delete'])->name('delete');
        }
        );

        // Font settings now live per language (Languages › Font Settings); keep the old URL working.
        Route::redirect('settings/fonts', '/admin/languages')->name('settings.fonts');

        // URL Structure Settings
        Route::get('settings/url-structure', [GlobalSettingController::class, 'urlStructureSettings'])->name('settings.url-structure');
        Route::patch('settings/url-structure', [GlobalSettingController::class, 'updateUrlStructureSettings'])->name('settings.url-structure.update');
    }
    );

    // Content Management - specific permissions for each resource
    Route::group([], function () {
        // Categories
        Route::resource('categories', CategoryController::class)->except(['show']);
        Route::get('categories/{category}', [CategoryController::class, 'show'])->name('categories.show');

        // Tags
        Route::resource('tags', TagController::class)->except(['show']);
        Route::get('tags/{tag}', [TagController::class, 'show'])->name('tags.show');

        // Media Library
        Route::resource('media', MediaController::class)->except(['create', 'edit'])
            ->middleware('permission:media.view')
            ->middlewareFor('store', 'permission:media.create')
            ->middlewareFor('update', 'permission:media.edit_all|media.edit_own')
            ->middlewareFor('destroy', 'permission:media.delete');
        Route::post('media/folder', [MediaController::class, 'storeFolder'])->name('media.storeFolder')->middleware('permission:media.create');
        Route::patch('media/folder/{media_folder}', [MediaController::class, 'updateFolder'])->name('media.updateFolder')->middleware('permission:media.edit_all|media.edit_own');
        Route::delete('media/folder/{media_folder}', [MediaController::class, 'deleteFolder'])->name('media.deleteFolder')->middleware('permission:media.delete');

        // Media Settings
        Route::prefix('media-settings')->name('media-settings.')->middleware('permission:settings.view')->group(function () {
            Route::get('/', [MediaSettingsController::class, 'index'])->name('index');
            Route::put('/', [MediaSettingsController::class, 'update'])->name('update')->middleware('permission:settings.manage');
        }
        );

        // Font Management (fixed GET paths go before the resource, or fonts/{font} would capture them)
        Route::get('fonts/duplicates', [FontController::class, 'duplicates'])->name('fonts.duplicates');
        Route::post('fonts/duplicates/delete', [FontController::class, 'deleteDuplicates'])->name('fonts.duplicates.delete');
        Route::get('fonts/conversion-capabilities', [FontController::class, 'conversionCapabilities'])->name('fonts.conversion-capabilities');
        Route::get('fonts/generate-css', [FontController::class, 'generateCss'])->name('fonts.generate-css');
        Route::resource('fonts', FontController::class);
        Route::post('fonts/scan-local', [FontController::class, 'scanLocal'])->name('fonts.scan-local');
        Route::post('fonts/{font}/convert', [FontController::class, 'convert'])->name('fonts.convert');
        Route::get('fonts/{font}/conversion-status', [FontController::class, 'conversionStatus'])->name('fonts.conversion-status');
        Route::post('fonts/bulk-convert', [FontController::class, 'bulkConvert'])->name('fonts.bulk-convert');
        Route::patch('fonts/update-order', [FontController::class, 'updateOrder'])->name('fonts.update-order');
    }
    );

    // Database updates (super admins only; checked in the controller). The permission is checked
    // first so people without it get a 403 rather than a password prompt.
    Route::middleware('permission:system.manage')->group(function () {
        Route::get('system/updates', [SystemUpdateController::class, 'index'])->name('system.updates')->middleware('password.confirm');
        Route::get('system/updates/source', [SystemUpdateController::class, 'source'])->name('system.updates.source')->middleware('password.confirm');
        Route::post('system/updates/preview', [SystemUpdateController::class, 'preview'])->name('system.updates.preview')->middleware('throttle:60,1');
        Route::post('system/updates/migrate', [SystemUpdateController::class, 'migrate'])->name('system.updates.migrate')->middleware('throttle:6,1');
        Route::post('system/updates/seed', [SystemUpdateController::class, 'seed'])->name('system.updates.seed')->middleware('throttle:6,1');
    });

    // Moved routes for auth protection
    Route::get('dashboard/monthly-stats', [DashboardController::class, 'getMonthlyStats'])->name('dashboard.monthly-stats')->middleware('permission:access-admin');

    // Appearance Management
    Route::prefix('menus')->name('menus.')->middleware('permission:appearance.manage')->group(function () {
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
    }
    );

    // Appearance routes with prefix
    Route::prefix('appearance')->name('appearance.')->middleware('permission:appearance.manage')->group(function () {
        Route::get('themes', [ThemesController::class, 'index'])->name('themes');
        Route::get('menus', [MenusController::class, 'index'])->name('menus');
        Route::resource('templates', TemplateController::class);
    }
    );

    // User, Role and Permission Management - specific permissions for each
    Route::group([], function () {
        // User Management routes
        Route::resource('users', UserController::class);
        Route::post('users/{user}/assign-role', [UserController::class, 'assignRole'])->name('users.assignRole');
        Route::post('users/{user}/approve', [UserController::class, 'approve'])->name('users.approve');
        Route::post('users/{user}/reject', [UserController::class, 'reject'])->name('users.reject');
        Route::post('users/{user}/suspend', [UserController::class, 'suspend'])->name('users.suspend');
        Route::post('users/{user}/unsuspend', [UserController::class, 'unsuspend'])->name('users.unsuspend');
        Route::patch('users/{user}/content-visibility', [UserController::class, 'updateContentVisibility'])->name('users.contentVisibility');
        Route::delete('users/{user}/remove-role', [UserController::class, 'removeRole'])->name('users.removeRole');
        Route::post('users/{user}/grant-permission', [UserController::class, 'grantPermission'])->name('users.grantPermission');
        Route::delete('users/{user}/revoke-permission', [UserController::class, 'revokePermission'])->name('users.revokePermission');
        Route::post('users/{user}/deny-permission', [UserController::class, 'denyPermission'])->name('users.denyPermission');
        Route::post('users/{user}/content-types', [UserController::class, 'allocateContentType'])->name('users.allocateContentType');
        Route::delete('users/{user}/content-types/{allocation}', [UserController::class, 'removeContentTypeAllocation'])->name('users.removeContentTypeAllocation');

        // Role Management routes
        Route::resource('roles', CmsRoleController::class)
            ->middleware('permission:roles.view|roles.manage')
            ->middlewareFor(['create', 'store'], 'permission:roles.manage')
            ->middlewareFor(['edit', 'update'], 'permission:roles.manage')
            ->middlewareFor('destroy', 'permission:roles.manage');

        // Permission Management routes
        // Permissions come from code (PermissionRegistry): this is a read-only reference.
        Route::resource('permissions', PermissionController::class)->only(['index', 'show']);
        Route::get('api/permissions', [PermissionController::class, 'getPermissions'])->name('api.permissions');

        // Team Management routes
        Route::resource('teams', TeamController::class);
        Route::post('teams/{team}/add-member', [TeamController::class, 'addMember'])->name('teams.addMember');
        Route::delete('teams/{team}/remove-member', [TeamController::class, 'removeMember'])->name('teams.removeMember');
        Route::get('teams/{team}/members', [TeamController::class, 'getMembers'])->name('teams.getMembers');
        Route::get('api/teams', [TeamController::class, 'getTeams'])->name('api.teams');
    }
    );

    // Language Management - requires specific permissions
    Route::group([], function () {
        // Static language paths must be registered before the {language} resource routes.
        Route::get('languages/font-settings', [LanguageController::class, 'fontSettings'])->name('languages.font-settings')->middleware('permission:languages.view|languages.manage');
        Route::put('languages/update-order', [LanguageController::class, 'updateOrder'])->name('languages.updateOrder')->middleware('permission:languages.manage');

        // Language CRUD routes
        Route::resource('languages', LanguageController::class)
            ->middleware('permission:languages.view|languages.manage')
            ->middlewareFor(['create', 'store', 'edit', 'update'], 'permission:languages.manage')
            ->middlewareFor('destroy', 'permission:languages.manage');
        Route::middleware('permission:languages.manage')->group(function () {
            Route::post('languages/{language}/toggle-status', [LanguageController::class, 'toggleStatus'])->name('languages.toggleStatus');
            Route::post('languages/{language}/set-default', [LanguageController::class, 'setDefault'])->name('languages.setDefault');
            Route::post('languages/{language}/set-admin-default', [LanguageController::class, 'setAdminDefault'])->name('languages.setAdminDefault');
            Route::post('languages/{language}/set-frontend-default', [LanguageController::class, 'setFrontendDefault'])->name('languages.setFrontendDefault');
            Route::post('languages/{language}/toggle-admin-status', [LanguageController::class, 'toggleAdminStatus'])->name('languages.toggleAdminStatus');
            Route::post('languages/{language}/toggle-frontend-status', [LanguageController::class, 'toggleFrontendStatus'])->name('languages.toggleFrontendStatus');
            Route::put('languages/{language}/font-settings', [LanguageController::class, 'updateFontSettings'])->name('languages.font-settings.update');
        });

        // Translation Management routes
        Route::middleware('permission:translations.view|translations.manage')->group(function () {
            Route::get('translations', [TranslationController::class, 'index'])->name('translations.index');
            Route::get('translations/{model_type}', [TranslationController::class, 'modelTranslations'])->name('translations.model');
            Route::get('translations/{model_type}/progress', [TranslationController::class, 'getProgress'])->name('translations.progress');
            Route::get('translations/{model_type}/{model_id}', [TranslationController::class, 'show'])->name('translations.show');
        });
        Route::middleware('permission:translations.manage')->group(function () {
            Route::post('translations/{model_type}/{model_id}', [TranslationController::class, 'store'])->name('translations.store');
            Route::put('translations/{model_type}/{model_id}/{language}', [TranslationController::class, 'update'])->name('translations.update');
            Route::delete('translations/{model_type}/{model_id}/{language}', [TranslationController::class, 'destroy'])->name('translations.destroy');
            Route::post('translations/{model_type}/{model_id}/copy', [TranslationController::class, 'copyTranslation'])->name('translations.copy');
            Route::post('translations/{model_type}/bulk-update', [TranslationController::class, 'bulkUpdate'])->name('translations.bulkUpdate');
        });

        // AI Translation routes
        Route::prefix('ai-translations')->name('ai-translations.')->middleware('permission:translations.manage')->group(function () {
            Route::get('providers',                            [AITranslationController::class, 'providers'])->name('providers');
            Route::get('content-type-list',                   [AITranslationController::class, 'contentTypeList'])->name('content-type-list');
            Route::get('activities',                          [AITranslationController::class, 'activities'])->name('activities');
            Route::post('translate-item',                     [AITranslationController::class, 'translateItem'])->name('translate-item');
            Route::post('translate-all',                      [AITranslationController::class, 'translateAll'])->name('translate-all');
            Route::get('{model_type}/{model_id}/view',        [AITranslationController::class, 'viewItem'])->name('view-item');
            Route::delete('activities',                       [AITranslationController::class, 'clearActivities'])->name('clear-activities');
        });

        // Language Files Management routes
        Route::middleware('permission:languages.manage')->group(function () {
        Route::get('language-files', [LanguageFileController::class, 'index'])->name('language-files.index');
        Route::get('language-files/create', [LanguageFileController::class, 'create'])->name('language-files.create');
        Route::post('language-files', [LanguageFileController::class, 'store'])->name('language-files.store');
        Route::get('language-files/{language}/{type}/{filename?}', [LanguageFileController::class, 'edit'])->name('language-files.edit');
        Route::put('language-files/{language}/{type}', [LanguageFileController::class, 'update'])->name('language-files.update');
        Route::delete('language-files/{language}/{type}/{filename?}', [LanguageFileController::class, 'destroy'])->name('language-files.destroy');
        Route::post('language-files/sync-keys', [LanguageFileController::class, 'syncKeys'])->name('language-files.sync-keys');
        });
    }
    );

    // Pagebuilder routes
    Route::middleware('permission:content.view')->group(function () {
        require __DIR__.'/pagebuilder.php';
    });

    // Comment Moderation routes
    Route::prefix('comments')->name('comments.')->middleware('permission:comments.manage')->group(function () {
        Route::get('/', [CommentController::class, 'index'])->name('index');
        Route::patch('{comment}/approve', [CommentController::class, 'approve'])->name('approve');
        Route::patch('{comment}/reject', [CommentController::class, 'reject'])->name('reject');
        Route::patch('{comment}/spam', [CommentController::class, 'spam'])->name('spam');
        Route::patch('{comment}/pin', [CommentController::class, 'togglePin'])->name('pin');
        Route::post('{comment}/reply', [CommentController::class, 'reply'])->name('reply');
        Route::delete('{comment}', [CommentController::class, 'destroy'])->name('destroy');
        Route::post('bulk', [CommentController::class, 'bulk'])->name('bulk');
    });

    // Chat Management routes
    Route::prefix('chat')->name('chat.')->middleware('permission:settings.manage')->group(function () {
        Route::get('/', [AdminChatController::class, 'index'])->name('index');
        Route::get('{conversationId}/messages', [AdminChatController::class, 'getMessages'])->name('messages');
        Route::post('{conversationId}/reply', [AdminChatController::class, 'sendReply'])->name('reply');
        Route::post('{conversationId}/assign', [AdminChatController::class, 'assign'])->name('assign');
        Route::post('{conversationId}/status', [AdminChatController::class, 'updateStatus'])->name('status');
        Route::post('{conversationId}/end', [AdminChatController::class, 'endConversation'])->name('end');
        Route::post('{conversationId}/review', [AdminChatController::class, 'submitReview'])->name('review');
    }
    );
});

// Public routes for font CSS
Route::get('fonts.css', [GlobalSettingController::class, 'getFontCss'])->name('fonts.css');

// General Settings
Route::middleware(['web', 'auth', 'account.approved', 'permission:settings.view'])->prefix('admin/settings')->name('admin.settings.')->group(function () {
    Route::get('/general', [GeneralSettingsController::class, 'index'])->name('general');
    Route::get('/general/content-types-pagebuilder', [GeneralSettingsController::class, 'contentTypePageBuilderSettings'])->name('general.content-types-pagebuilder');
    Route::get('/ai-providers', [AIProviderSettingsController::class, 'index'])->name('ai-providers');

    Route::middleware('permission:settings.manage')->group(function () {
        Route::post('/general/pagebuilder', [GeneralSettingsController::class, 'updatePageBuilder'])->name('general.pagebuilder');
        Route::post('/general/content-types-pagebuilder/{id}', [GeneralSettingsController::class, 'updateContentTypePageBuilder'])->name('general.content-types-pagebuilder.update');
        Route::post('/general/coming-soon', [GeneralSettingsController::class, 'updateComingSoon'])->name('general.coming-soon');
        Route::post('/general/chat-widget', [GeneralSettingsController::class, 'updateChatWidget'])->name('general.chat-widget');
        Route::post('/general/coming-soon-password', [GeneralSettingsController::class, 'updateComingSoonPassword'])->name('general.coming-soon-password');

        // AI Providers Settings
        Route::put('/ai-providers/{key}', [AIProviderSettingsController::class, 'update'])->name('ai-providers.update');
        Route::post('/ai-providers/custom', [AIProviderSettingsController::class, 'storeCustom'])->name('ai-providers.store-custom');
        Route::delete('/ai-providers/{key}', [AIProviderSettingsController::class, 'destroy'])->name('ai-providers.destroy');
        Route::get('/ai-providers/{key}/api-key', [AIProviderSettingsController::class, 'getApiKey'])->name('ai-providers.get-api-key');
        Route::get('/ai-providers/{key}/models', [AIProviderSettingsController::class, 'fetchModels'])->name('ai-providers.fetch-models');
    });
});

// Coming soon password verification (public, rate-limited)
Route::post('/coming-soon/verify', [ComingSoonPasswordController::class, 'verify'])
    ->middleware(['web', 'throttle:10,1'])
    ->name('coming-soon.verify');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

if (app()->environment('local')) {
    // Test route (local only)
    Route::get('/test', function () {
        return response()->json(['message' => 'Web routes are working']);
    });

    // Public Page Builder Test Routes (local only — no authentication)
    require __DIR__.'/dev.php';
}
