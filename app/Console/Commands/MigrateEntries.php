<?php

namespace App\Console\Commands;

use App\Services\Entries\LegacyEntryImporter;
use Illuminate\Console\Command;

class MigrateEntries extends Command
{
    protected $signature = 'cms:migrate-entries {--dry-run : Report what would be copied, change nothing} {--type= : Only this content type (api_id)}';

    protected $description = 'Copy entries from the old content_* tables into the shared entries tables (Phase 3.3)';

    public function handle(LegacyEntryImporter $importer): int
    {
        $report = $importer->run((bool) $this->option('dry-run'), $this->option('type') ?: null);

        $this->info($report['dry_run'] ? 'Dry run: nothing was saved.' : 'Copied.');
        $this->line("Categories and tags: {$report['terms']['created']} copied, {$report['terms']['skipped']} already there.");
        $this->table(
            ['Type', 'Table', 'Rows', 'Copied', 'Already there', 'Translations', 'Category/tag links', 'Comments linked'],
            array_map(fn (array $type) => array_values($type), $report['types'])
        );
        foreach ($report['warnings'] as $warning) {
            $this->warn($warning);
        }

        return self::SUCCESS;
    }
}
