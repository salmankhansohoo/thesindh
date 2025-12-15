<?php

namespace App\Providers;

use App\Services\TranslationService;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Route;
use App\Models\ContentType;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Register the TranslationService as a singleton
        $this->app->singleton(TranslationService::class, function ($app) {
            return new TranslationService();
        });

        // Load translation helper functions
        if (file_exists(app_path('Helpers/TranslationHelper.php'))) {
            require_once app_path('Helpers/TranslationHelper.php');
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // URL::forceScheme('https');
        // No custom cloud storage drivers to register if not using external packages.
        // Laravel's built-in s3, local, public drivers will be configured via config/filesystems.php
        Route::bind('contentType', function ($value) {
            return ContentType::where('api_id', $value)->firstOrFail();
        });
    }
}
