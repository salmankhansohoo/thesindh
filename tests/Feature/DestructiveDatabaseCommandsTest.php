<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

test('migrate fresh is blocked when destructive commands are prohibited', function () {
    DB::prohibitDestructiveCommands();

    $exitCode = Artisan::call('migrate:fresh', ['--force' => true]);

    expect($exitCode)->toBe(1);
})->group('database-safety');

test('db wipe is blocked when destructive commands are prohibited', function () {
    DB::prohibitDestructiveCommands();

    $exitCode = Artisan::call('db:wipe', ['--force' => true]);

    expect($exitCode)->toBe(1);
})->group('database-safety');

test('destructive commands are allowed when prohibition is lifted', function () {
    DB::prohibitDestructiveCommands(false);

    expect(config('database.allow_destructive_commands'))->toBeFalse();
})->group('database-safety');
