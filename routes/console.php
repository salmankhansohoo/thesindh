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

// Scheduled entries become visible on their date anyway; this keeps their status accurate.
Schedule::command('entries:publish-scheduled')->everyFiveMinutes()->withoutOverlapping();

// Housekeeping: expired password-reset tokens, and failed jobs older than 30 days.
Schedule::command('auth:clear-resets')->daily();
Schedule::command('queue:prune-failed --hours=720')->daily();

// Backups of the database and uploaded files to the destinations chosen in Admin › Backup
// (this server, Google Drive, S3), then old ones removed and their health checked.
Schedule::command('backup:run')->dailyAt('02:00')->withoutOverlapping(120);
Schedule::command('backup:clean')->dailyAt('03:30');
Schedule::command('backup:monitor')->dailyAt('04:00');
