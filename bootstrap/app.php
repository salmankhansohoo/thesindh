<?php

use App\Http\Middleware\AdvancedResourcePermissionMiddleware;
use App\Http\Middleware\CheckDomain;
use App\Http\Middleware\CheckPermission;
use App\Http\Middleware\CheckRole;
use App\Http\Middleware\CheckRoleOrPermission;
use App\Http\Middleware\ComingSoonMiddleware;
use App\Http\Middleware\EnsureAccountApproved;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\LanguageMiddleware;
use App\Http\Middleware\ResourcePermissionMiddleware;
use App\Providers\AppServiceProvider;
use App\Providers\AuthorizationServiceProvider;
use App\Providers\DynamicRouteServiceProvider;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Same-origin admin/Inertia + axios can use session auth on /api routes (Sanctum SPA).
        $middleware->statefulApi();

        $middleware->web(append: [
            CheckDomain::class,
            LanguageMiddleware::class,
            ComingSoonMiddleware::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        // Register custom middleware aliases
        $middleware->alias([
            'role' => CheckRole::class,
            'permission' => CheckPermission::class,
            'role_or_permission' => CheckRoleOrPermission::class,
            'resource.permission' => ResourcePermissionMiddleware::class,
            'resource.permission.advanced' => AdvancedResourcePermissionMiddleware::class,
            'lang' => LanguageMiddleware::class,
            'account.approved' => EnsureAccountApproved::class,
        ]);
    })
    ->withProviders([
        AppServiceProvider::class,
        AuthorizationServiceProvider::class,
        DynamicRouteServiceProvider::class,
    ])
    ->withExceptions(function () {
        //
    })->create();
