<?php

namespace App\Providers;

use App\Models\ContentType;
use App\Models\GlobalSetting;
use App\Services\TranslationService;
use Illuminate\Database\Events\MigrationsEnded;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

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
        if ($this->shouldProhibitDestructiveDatabaseCommands()) {
            DB::prohibitDestructiveCommands();
        }

        // URL::forceScheme('https');
        // No custom cloud storage drivers to register if not using external packages.
        // Laravel's built-in s3, local, public drivers will be configured via config/filesystems.php
        Route::bind('contentType', function ($value) {
            return ContentType::where('api_id', $value)->firstOrFail();
        });

        // Migrations may write settings directly, so the cached copy is dropped after every run.
        Event::listen(MigrationsEnded::class, fn () => GlobalSetting::flushCache());

        // Channel rules for private broadcasts (admin.chat). /broadcasting/auth itself is in routes/web.php.
        require base_path('routes/channels.php');
    }

    protected function shouldProhibitDestructiveDatabaseCommands(): bool
    {
        if ($this->app->runningUnitTests()) {
            return false;
        }

        return ! config('database.allow_destructive_commands', false);
    }
}
