<?php

namespace App\Providers;

use App\Services\Settings\SystemSettings;
use App\Models\ContentType;
use App\Models\GlobalSetting;
use App\Services\BackupDestinations;
use App\Services\TranslationService;
use Illuminate\Console\Events\CommandStarting;
use Illuminate\Database\Events\MigrationsEnded;
use Illuminate\Filesystem\FilesystemAdapter;
use League\Flysystem\Filesystem;
use Masbug\Flysystem\GoogleDriveAdapter;
use Spatie\Backup\Events\BackupHasFailed;
use Spatie\Backup\Events\BackupWasSuccessful;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // One per request, so each user's permissions are read once (see AccessService).
        $this->app->singleton(\App\Services\Access\AccessService::class);

        // The site's languages, read once per request (shared entries).
        $this->app->scoped(\App\Services\Entries\Locales::class);
        $this->app->scoped(\App\Services\Entries\EntryTable::class);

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

        // Backup destinations, media protection, AI defaults and chat polling saved in
        // Admin › Settings › Integrations and system override their .env values.
        SystemSettings::apply();

        // URL::forceScheme('https');
        // No custom cloud storage drivers to register if not using external packages.
        // Laravel's built-in s3, local, public drivers will be configured via config/filesystems.php
        Route::bind('contentType', function ($value) {
            return ContentType::where('api_id', $value)->firstOrFail();
        });

        // Migrations may write settings and role assignments directly, so both caches are dropped after every run.
        Event::listen(MigrationsEnded::class, function () {
            GlobalSetting::flushCache();
            app(\App\Services\Access\AccessService::class)->flush();
        });

        // Channel rules for private broadcasts (admin.chat). /broadcasting/auth itself is in routes/web.php.
        require base_path('routes/channels.php');

        // Backups (spatie/laravel-backup): every backup command uses the destinations chosen in Admin › Backup.
        Event::listen(CommandStarting::class, function (CommandStarting $event) {
            if (str_starts_with((string) $event->command, 'backup:')) {
                app(BackupDestinations::class)->apply();
            }
        });

        Event::listen(BackupWasSuccessful::class, fn (BackupWasSuccessful $event) => app(BackupDestinations::class)->recordResult(true, $event->diskName));
        Event::listen(BackupHasFailed::class, fn (BackupHasFailed $event) => app(BackupDestinations::class)->recordResult(false, $event->diskName));

        // "google" disk for Drive backups (config/filesystems.php). The token is only fetched when the disk is used.
        Storage::extend('google', function ($app, array $config) {
            $client = new \Google\Client();
            $client->setClientId((string) $config['clientId']);
            $client->setClientSecret((string) $config['clientSecret']);
            $client->refreshToken((string) $config['refreshToken']);

            $adapter = new GoogleDriveAdapter(new \Google\Service\Drive($client), $config['folder'] ?? null);

            return new FilesystemAdapter(new Filesystem($adapter), $adapter, $config);
        });
    }

    protected function shouldProhibitDestructiveDatabaseCommands(): bool
    {
        if ($this->app->runningUnitTests()) {
            return false;
        }

        return ! config('database.allow_destructive_commands', false);
    }
}
