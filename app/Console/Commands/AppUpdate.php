<?php

namespace App\Console\Commands;

use App\Services\SystemUpdateService;
use Illuminate\Console\Command;

/**
 * One command for deploys: apply pending migrations and clear caches.
 * Same code path as the "Run updates" button in Admin › Settings › Database updates.
 */
class AppUpdate extends Command
{
    protected $signature = 'app:update';

    protected $description = 'Apply pending database updates and clear caches (same as the admin "Run updates" button)';

    public function handle(SystemUpdateService $updates): int
    {
        $pending = $updates->pendingMigrations();

        if ($pending === []) {
            $this->info('Database is up to date.');

            return self::SUCCESS;
        }

        $this->line('Applying '.count($pending).' update(s):');
        foreach ($pending as $migration) {
            $this->line("  • {$migration}");
        }

        $this->output->write($updates->runMigrations());
        $this->info('Done.');

        return self::SUCCESS;
    }
}
