<?php

namespace App\Console\Commands;

use App\Services\Access\RolesMigration;
use Illuminate\Console\Command;

/**
 * Shows (--dry-run) or applies the move of roles and people onto the new permissions (milestone 2.4).
 * The migration 2026_11_04_100000 runs the same thing once.
 */
class MigrateAccess extends Command
{
    protected $signature = 'access:migrate {--dry-run : List the changes without making them}';

    protected $description = 'Move roles and people onto the module.action permissions, merge roles and keep one role per person';

    public function handle(RolesMigration $migration): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $plan = $dryRun ? $migration->plan() : $migration->apply();

        $this->info($dryRun ? 'Planned changes (nothing changed):' : 'Applied:');

        $this->line('New permissions added to roles (old ones kept):');
        $this->table(['Role', 'Adds'], collect($plan['roles'])->map(fn ($permissions, $role) => [$role, implode(', ', $permissions)])->values()->all());

        if ($plan['overrides'] !== []) {
            $this->table(['User', 'Override', 'Also as'], collect($plan['overrides'])->map(fn ($o) => [$o['user_id'], $o['from'], implode(', ', $o['to'])])->all());
        }

        foreach ($plan['merges'] as $from => $merge) {
            $this->line("Role {$from} merged into {$merge['into']} (".count($merge['users']).' people moved).');
        }

        foreach ($plan['renames'] as $slug => $name) {
            $this->line("Role {$slug} renamed to \"{$name}\".");
        }

        $this->line('People keeping only their highest role:');
        $this->table(['User', 'Email', 'Keeps', 'Loses'], collect($plan['single_role'])->map(fn ($p) => [$p['user_id'], $p['email'], $p['keep'], implode(', ', $p['remove'])])->all());

        return self::SUCCESS;
    }
}
