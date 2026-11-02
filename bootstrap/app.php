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
use App\Http\Middleware\SecurityHeaders;
use App\Providers\AppServiceProvider;
use App\Providers\AuthorizationServiceProvider;
use App\Providers\DynamicRouteServiceProvider;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // chat_token is a random secret checked against a stored hash, so it needs no encryption
        // (and must read the same on stateful and plain API requests).
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state', 'chat_token']);

        // Same-origin admin/Inertia + axios can use session auth on /api routes (Sanctum SPA).
        $middleware->statefulApi();

        // Public API: at most 300 requests a minute per visitor (stops floods, leaves room for admin screens).
        $middleware->throttleApi('300,1');

        $middleware->append(SecurityHeaders::class);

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
            'content-type.allocated' => \App\Http\Middleware\EnsureContentTypeAllocated::class,
        ]);
    })
    ->withProviders([
        AppServiceProvider::class,
        AuthorizationServiceProvider::class,
        DynamicRouteServiceProvider::class,
    ])
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->render(function (PostTooLargeException $exception, Request $request) {
            if (! $request->expectsJson() && ! $request->ajax()) {
                return null;
            }

            $maxMb = (int) \App\Models\MediaSetting::get('max_file_size', 10);

            return response()->json([
                'success' => false,
                'message' => "The uploaded file exceeds the server upload limit. Maximum allowed size is {$maxMb}MB (Media Settings).",
            ], 413);
        });

        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if (! in_array($status, [403, 404, 500, 503], true)) {
                return $response;
            }

            if ($request->is('api/*') || ($request->expectsJson() && ! $request->header('X-Inertia'))) {
                return $response;
            }

            $message = $exception instanceof HttpException ? $exception->getMessage() : null;

            if ($message === '' || $message === 'Forbidden' || $message === 'Not Found') {
                $message = null;
            }

            return Inertia::render('Error', [
                'status' => $status,
                'message' => $message,
                'context' => $request->is('admin/*') ? 'admin' : 'public',
            ])->toResponse($request)->setStatusCode($status);
        });
    })->create();
