<?php

namespace App\Console\Commands;

use App\Services\Entries\PublishingService;
use Illuminate\Console\Command;

class PublishScheduledEntries extends Command
{
    protected $signature = 'entries:publish-scheduled';

    protected $description = 'Mark scheduled entries whose publish date has arrived as published';

    public function handle(PublishingService $publishing): int
    {
        $count = $publishing->publishDue();
        $this->info("Published {$count} scheduled ".str('entry')->plural($count).'.');

        return self::SUCCESS;
    }
}
