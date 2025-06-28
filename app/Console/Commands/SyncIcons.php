<?php

namespace App\Console\Commands;

use App\Services\IconSyncService;
use Illuminate\Console\Command;

class SyncIcons extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'icons:sync {--check : Only check for changes without syncing} {--force : Force full sync}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sync Lucide icons with the database';

    /**
     * Execute the console command.
     */
    public function handle(IconSyncService $iconService)
    {
        $this->info('🔍 Checking icon sync status...');
        
        // Get current status
        $status = $iconService->getSyncStatus();
        
        $this->table(
            ['Metric', 'Value'],
            [
                ['JSON file exists', $status['json_exists'] ? '✅ Yes' : '❌ No'],
                ['Icons in JSON', $status['json_icons_count']],
                ['Icons in database', $status['db_icons_count']],
                ['Sync needed', $status['sync_needed'] ? '⚠️ Yes' : '✅ No'],
            ]
        );
        
        if (!$status['json_exists']) {
            $this->error('❌ Lucide icons JSON file not found. Please run the export script first.');
            return 1;
        }
        
        if ($this->option('check')) {
            $this->info('🔍 Check-only mode - no changes will be made.');
            return 0;
        }
        
        if ($this->option('force')) {
            $this->info('🔄 Force syncing all icons...');
            $result = $iconService->forceSyncIcons();
            
            $this->table(
                ['Action', 'Count'],
                [
                    ['Synced (new)', $result['synced']],
                    ['Updated', $result['updated']],
                    ['Orphaned removed', $result['orphaned_removed']],
                    ['Total processed', $result['total']],
                ]
            );
        } else {
            $this->info('🔄 Checking for changes and performing incremental sync...');
            $result = $iconService->checkAndSyncIcons();
            
            $this->table(
                ['Action', 'Count'],
                [
                    ['Added (new icons)', $result['added']],
                    ['Updated', $result['updated']],
                    ['Unchanged', $result['unchanged']],
                    ['Orphaned (in DB but not JSON)', $result['orphaned']],
                    ['Errors', $result['errors']],
                    ['Total in JSON', $result['total_json']],
                    ['Total in DB (before)', $result['total_db']],
                    ['Total in DB (after)', $result['total_after_sync']],
                ]
            );
        }
        
        // Final status
        $finalStatus = $iconService->getSyncStatus();
        $this->info('✅ Sync completed!');
        $this->info("📊 Final count: {$finalStatus['db_icons_count']} icons in database");
        
        if ($finalStatus['sync_needed']) {
            $this->warn('⚠️ Sync may still be needed. Consider running with --force if issues persist.');
        }
        
        return 0;
    }
}
