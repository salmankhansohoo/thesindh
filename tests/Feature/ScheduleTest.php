<?php

namespace Tests\Feature;

use Illuminate\Console\Scheduling\Schedule;
use Tests\TestCase;

/**
 * Milestone 1.4: the jobs the server's single cron entry runs.
 */
class ScheduleTest extends TestCase
{
    public function test_queued_jobs_and_housekeeping_are_scheduled(): void
    {
        $commands = collect(app(Schedule::class)->events())->map(fn ($event) => $event->command)->implode("\n");

        expect($commands)->toContain('queue:work --stop-when-empty')
            ->toContain('auth:clear-resets')
            ->toContain('queue:prune-failed');
    }
}
