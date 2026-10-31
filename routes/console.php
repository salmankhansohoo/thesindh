<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| Scheduled tasks
|--------------------------------------------------------------------------
|
| Needs one cron entry on the server (Hostinger: hPanel › Advanced › Cron Jobs):
|
|   * * * * * cd /path/to/site && php artisan schedule:run >> /dev/null 2>&1
|
| Scheduled publishing needs no task: entries with a future publish date stay
| hidden until then (PublicEntryVisibility).
|
*/

// Shared hosting has no always-on queue worker, so process queued jobs (media
// thumbnails, font conversion) in short runs every minute.
Schedule::command('queue:work --stop-when-empty --max-time=50 --tries=3')
    ->everyMinute()
    ->withoutOverlapping(5)
    ->runInBackground();

// Housekeeping: expired password-reset tokens, and failed jobs older than 30 days.
Schedule::command('auth:clear-resets')->daily();
Schedule::command('queue:prune-failed --hours=720')->daily();
