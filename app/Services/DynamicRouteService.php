<?php

namespace App\Services;

use App\Http\Controllers\Frontend\FrontendController;
use App\Models\ContentType;
use App\Models\GlobalSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class DynamicRouteService
{
    protected UrlStructureService $urlService;

    public function __construct(UrlStructureService $urlService)
    {
        $this->urlService = $urlService;
    }

    /**
     * Register all dynamic public routes
     */
    public function registerRoutes(): void
    {
        // Register all routes within the web middleware group
        Route::middleware('web')->group(function () {
            // Register basic routes
            $this->registerBasicRoutes();

            // Register content type routes
            $this->registerContentTypeRoutes();

            // Register catch-all route for 404
            $this->registerCatchAllRoute();
        });
    }

    /**
     * Register basic public routes (home, blog, etc.)
     */
    protected function registerBasicRoutes(): void
    {
        // Home page - check if '/' is already registered
        if (! $this->namedRouteIsRegistered('public.home')
            && ! $this->namedRouteIsRegistered('home')
            && ! $this->safelyMatchRoute('/')) {
            Route::get('/', [FrontendController::class, 'home'])
                ->name('public.home');
        }

        // Blog listing — routes/web.php registers /posts as public.blogs.*
        if (! $this->namedRouteIsRegistered('public.blogs.index')
            && ! $this->namedRouteIsRegistered('public.blogs.show')) {
            $blogPattern = GlobalSetting::getSetting('blog_url_pattern', '/blog');
            if (! $this->safelyMatchRoute($blogPattern)) {
                Route::get($blogPattern, [FrontendController::class, 'showBlog'])
                    ->name('public.blogs.index');
            }
        }

        // Pages - dynamic based on URL structure
        $pagePattern = $this->getPageRoutePattern();
        if (! $this->namedRouteIsRegistered('public.pages.show')) {
            Route::get($pagePattern, [FrontendController::class, 'showPage'])
                ->name('public.pages.show');
        }

        // Posts - dynamic based on URL structure
        $postPattern = $this->getPostRoutePattern();
        if (! $this->namedRouteIsRegistered('public.posts.show')
            && ! $this->namedRouteIsRegistered('public.blogs.show')) {
            Route::get($postPattern, [FrontendController::class, 'showPost'])
                ->name('public.posts.show');
        }
    }

    /**
     * Register routes for dynamic content types
     */
    protected function registerContentTypeRoutes(): void
    {
        $contentTypes = $this->getEnabledContentTypes();

        foreach ($contentTypes as $contentType) {
            if (! $contentType->is_frontend_enabled) {
                continue;
            }

            $frontendSlug = $contentType->getFrontendSlug();

            // Collection type - show individual entries
            if ($contentType->kind === 'collection') {
                $pattern = $this->getContentManagerRoutePattern($contentType);

                // Only register if the pattern/URI is not already taken
                if (! $this->safelyMatchRoute($pattern)) {
                    Route::get($pattern, function ($identifier) use ($contentType) {
                        return app(FrontendController::class)->showContentManager($contentType->api_id, $identifier);
                    })->name("content.{$contentType->api_id}.show");
                }

                // Collection listing page
                $listingUri = "/{$frontendSlug}";
                if (! $this->safelyMatchRoute($listingUri)) {
                    Route::get($listingUri, [FrontendController::class, 'showContentManagerListing'])
                        ->name("content.{$contentType->api_id}.index");
                }
            }

            // Single type - only show the single entry
            if ($contentType->kind === 'single') {
                $uri = "/{$frontendSlug}";
                if (! $this->safelyMatchRoute($uri)) {
                    Route::get($uri, function () use ($contentType) {
                        return app(FrontendController::class)->showContentManager($contentType->api_id, null);
                    })->name("content.{$contentType->api_id}.show");
                }
            }
        }
    }

    /**
     * Register catch-all route for 404 handling
     */
    protected function registerCatchAllRoute(): void
    {
        Route::fallback(function () {
            return Inertia::render('Frontend/404', [
                'error' => 'Page not found',
            ]);
        });
    }

    /**
     * Get the route pattern for pages based on URL structure settings
     */
    protected function getPageRoutePattern(): string
    {
        $structure = GlobalSetting::getSetting('page_url_structure', '/{slug}');

        // Convert pattern to route parameter format
        $pattern = $this->convertPatternToRoute($structure);

        return $pattern;
    }

    /**
     * Get the route pattern for posts based on URL structure settings
     */
    protected function getPostRoutePattern(): string
    {
        $structure = GlobalSetting::getSetting('post_url_structure', '/blog/{slug}');

        // Convert pattern to route parameter format
        $pattern = $this->convertPatternToRoute($structure);

        return $pattern;
    }

    /**
     * Get the route pattern for dynamic content
     */
    protected function getContentManagerRoutePattern(ContentType $contentType): string
    {
        $pattern = $contentType->url_pattern ?: "/{$contentType->getFrontendSlug()}/{identifier}";

        // Convert pattern to route parameter format
        $pattern = $this->convertPatternToRoute($pattern);

        return $pattern;
    }

    /**
     * Convert URL pattern to Laravel route format
     */
    protected function convertPatternToRoute(string $pattern): string
    {
        // Replace placeholders with route parameters
        $route = str_replace(
            ['{slug}', '{id}', '{year}', '{month}', '{day}', '{category}', '{parent}'],
            ['{identifier}', '{identifier}', '{year?}', '{month?}', '{day?}', '{category?}', '{parent?}'],
            $pattern
        );

        // Clean up the route
        $route = preg_replace('/\/+/', '/', $route); // Remove multiple slashes
        $route = rtrim($route, '/'); // Remove trailing slash

        return $route ?: '/';
    }

    /**
     * Check if a named route is already registered.
     *
     * Do not use RouteCollection::hasNamedRoute() here — during the booted
     * callback the name lookup table may not be refreshed yet.
     */
    protected function namedRouteIsRegistered(string $name): bool
    {
        foreach (Route::getRoutes() as $route) {
            if ($route->getName() === $name) {
                return true;
            }
        }

        return false;
    }

    /**
     * Safely check if a route matches a URI without throwing exceptions
     */
    protected function safelyMatchRoute(string $uri): bool
    {
        try {
            Route::getRoutes()->match(request()->create($uri));

            return true;
        } catch (NotFoundHttpException $e) {
            return false;
        } catch (MethodNotAllowedHttpException $e) {
            return true; // The URI exists but for a different method
        } catch (\Exception $e) {
            // Handle any other exceptions that might be thrown by route parameter binding, etc.
            return false;
        }
    }

    /**
     * Get enabled content types with caching
     */
    protected function getEnabledContentTypes()
    {
        return Cache::remember('enabled_content_types', 3600, function () {
            return ContentType::where('is_frontend_enabled', true)
                ->get();
        });
    }

    /**
     * Clear route cache when content types are updated
     */
    public function clearCache(): void
    {
        Cache::forget('enabled_content_types');
    }

    /**
     * Generate a preview URL for a given pattern and content
     */
    public function generatePreviewUrl(string $pattern, $content, string $type = 'post'): string
    {
        return $this->urlService->processPattern($pattern, $content, $type);
    }

    /**
     * Get all registered route names for content types
     */
    public function getContentTypeRouteNames(): array
    {
        $contentTypes = $this->getEnabledContentTypes();
        $routeNames = [];

        foreach ($contentTypes as $contentType) {
            $routeNames[$contentType->api_id] = [
                'show' => "content.{$contentType->api_id}.show",
                'index' => "content.{$contentType->api_id}.index",
                'frontend_slug' => $contentType->getFrontendSlug(),
            ];
        }

        return $routeNames;
    }
}
