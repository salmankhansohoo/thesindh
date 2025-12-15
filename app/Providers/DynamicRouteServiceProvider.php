<?php

namespace App\Providers;

use App\Services\DynamicRouteService;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Route;

class DynamicRouteServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(DynamicRouteService::class, function ($app) {
            return new DynamicRouteService($app->make(\App\Services\UrlStructureService::class));
        });
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        // Register dynamic routes after all other routes are loaded
        $this->app->booted(function () {
            $this->registerDynamicRoutes();
        });
    }

    /**
     * Register dynamic public routes
     */
    protected function registerDynamicRoutes(): void
    {
        // Only register dynamic routes in web environment
        if ($this->app->environment('testing')) {
            return;
        }

        try {
            $dynamicRouteService = $this->app->make(DynamicRouteService::class);
            $dynamicRouteService->registerRoutes();
        } catch (\Exception $e) {
            // Log error but don't break the application
            \Log::error('Failed to register dynamic routes: ' . $e->getMessage());
        }
    }
} 