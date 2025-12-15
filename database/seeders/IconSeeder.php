<?php

namespace Database\Seeders;

use App\Services\IconSyncService;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class IconSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $iconService = new IconSyncService();
        
        $this->command->info('Syncing Lucide icons with database...');
        
        $result = $iconService->syncLucideIcons();
        
        $this->command->info("Icon sync completed:");
        $this->command->info("- Synced: {$result['synced']} new icons");
        $this->command->info("- Updated: {$result['updated']} existing icons");
        $this->command->info("- Errors: {$result['errors']}");
        $this->command->info("- Total: {$result['total']} icons processed");
    }
}
