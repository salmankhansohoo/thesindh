<?php

namespace App\Services;

use App\Models\SystemUpdateRun;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Cache\Lock;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Throwable;

/**
 * Applies database updates without shell access.
 *
 * Used by Admin › Settings › Database updates and by `php artisan app:update`,
 * so the browser button and a deploy script do exactly the same thing.
 */
class SystemUpdateService
{
    public function __construct(private Migrator $migrator) {}

    /**
     * Migration names that exist in the codebase but have not run yet.
     *
     * @return list<string>
     */
    public function pendingMigrations(): array
    {
        if (! $this->migrator->repositoryExists()) {
            return array_values(array_map(
                fn (string $path) => $this->migrator->getMigrationName($path),
                $this->migrationFiles(),
            ));
        }

        $ran = $this->migrator->getRepository()->getRan();

        return array_values(array_diff(
            array_map(fn (string $path) => $this->migrator->getMigrationName($path), $this->migrationFiles()),
            $ran,
        ));
    }

    /**
     * Cached count for cheap checks (dashboard notice, sidebar badge).
     */
    public function pendingCount(): int
    {
        return Cache::remember('system_update_pending_count', 300, fn () => count($this->pendingMigrations()));
    }

    /**
     * Run all pending migrations, then clear caches. Returns the console output.
     */
    public function runMigrations(): string
    {
        return $this->exclusively(fn () => $this->recorded('migrate', null, function () {
            if (! $this->migrator->repositoryExists()) {
                Artisan::call('migrate:install');
            }

            Artisan::call('migrate', ['--force' => true]);
            $output = Artisan::output();

            $output .= $this->clearCaches();
            Log::info('System update: migrations run from the admin panel', ['user_id' => auth()->id()]);

            return $output;
        }));
    }

    /**
     * Seeders an admin may run, keyed by their config key.
     *
     * @return array<string, array{class: string, label: string, description: string, mode: string}>
     */
    public function seeders(): array
    {
        return config('system-update.seeders', []);
    }

    /**
     * Run one whitelisted seeder by its config key. Returns the console output.
     */
    public function runSeeder(string $key): string
    {
        $seeder = $this->seeders()[$key] ?? throw new RuntimeException("Unknown seeder [{$key}].");

        return $this->exclusively(fn () => $this->recorded('seed', $key, function () use ($seeder) {
            Artisan::call('db:seed', ['--class' => $seeder['class'], '--force' => true]);
            $output = Artisan::output();

            $output .= $this->clearCaches();
            Log::info('System update: seeder run from the admin panel', ['seeder' => $seeder['class'], 'user_id' => auth()->id()]);

            return $output;
        }));
    }

    /**
     * Run a task and store it in system_update_runs (who, when, what it applied, result).
     * The table is created by a migration, so the very first migrate run records itself once done.
     */
    private function recorded(string $type, ?string $target, callable $task): string
    {
        $startedAt = now();
        $pendingBefore = $type === 'migrate' ? $this->pendingMigrations() : [];

        try {
            $output = $task();
        } catch (Throwable $e) {
            $this->storeRun($type, $target, 'failed', $startedAt, $e->getMessage(), $pendingBefore);

            throw $e;
        }

        $this->storeRun($type, $target, 'success', $startedAt, $output, $pendingBefore);

        return $output;
    }

    private function storeRun(string $type, ?string $target, string $status, CarbonInterface $startedAt, string $output, array $pendingBefore): void
    {
        try {
            if (! Schema::hasTable('system_update_runs')) {
                return;
            }

            SystemUpdateRun::create([
                'type' => $type,
                'target' => $target,
                'status' => $status,
                'source' => app()->runningInConsole() ? 'cli' : 'web',
                // Migrations that were pending before and are recorded as run now.
                'migrations' => $type === 'migrate' ? array_values(array_diff($pendingBefore, $this->pendingMigrations())) : null,
                'output' => trim($output),
                'duration_ms' => (int) $startedAt->diffInMilliseconds(now()),
                'user_id' => auth()->id(),
                'started_at' => $startedAt,
                'finished_at' => now(),
            ]);
        } catch (Throwable $e) {
            // History is a convenience; never fail an update because it could not be written.
            report($e);
        }
    }

    private function clearCaches(): string
    {
        Artisan::call('optimize:clear');
        Cache::forget('system_update_pending_count');

        return "\n".Artisan::output();
    }

    /**
     * One update at a time, even if two admins click at once.
     */
    private function exclusively(callable $callback): string
    {
        /** @var Lock $lock */
        $lock = Cache::lock('system-update', 600);

        if (! $lock->get()) {
            throw new RuntimeException('Another update is already running. Please wait a moment and try again.');
        }

        try {
            return $callback();
        } finally {
            $lock->release();
        }
    }

    /**
     * @return array<string, string>
     */
    private function migrationFiles(): array
    {
        return $this->migrator->getMigrationFiles(
            array_merge([database_path('migrations')], $this->migrator->paths())
        );
    }
}
