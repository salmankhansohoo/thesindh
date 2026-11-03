<?php

namespace App\Console\Commands;

use App\Services\Entries\EntryMigrationVerifier;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class VerifyEntries extends Command
{
    protected $signature = 'cms:verify-entries {--sample=20 : Entries per type to compare field by field}';

    protected $description = 'Check the shared entries against the old content_* tables and write the old-to-new URL map';

    public function handle(EntryMigrationVerifier $verifier): int
    {
        $report = $verifier->run(max(1, (int) $this->option('sample')));

        $this->table(['Type', 'Old rows', 'New entries', 'Old public', 'New public', 'Match'],
            array_map(fn (array $row) => [...array_slice(array_values($row), 0, 5), $row['ok'] ? 'yes' : 'NO'], $report['types']));

        $lines = ["type,legacy_id,entry_id,old_url,new_url,changed"];
        foreach ($report['url_map'] as $url) {
            $lines[] = implode(',', array_map(fn ($value) => '"'.str_replace('"', '""', (string) $value).'"', [...array_values($url), $url['old_url'] !== $url['new_url'] ? 'yes' : 'no']));
        }
        $path = 'reports/entry-url-map-'.now()->format('Ymd-His').'.csv';
        Storage::disk('local')->put($path, implode("\n", $lines)."\n");

        $changed = count(array_filter($report['url_map'], fn ($url) => $url['old_url'] !== $url['new_url']));
        $this->line(count($report['url_map'])." public URLs mapped, {$changed} change (need a 301). Map: ".Storage::disk('local')->path($path));

        foreach ($report['differences'] as $difference) {
            $this->warn($difference);
        }
        if ($report['differences'] === []) {
            $this->info('Everything matches.');

            return self::SUCCESS;
        }

        return self::FAILURE;
    }
}
