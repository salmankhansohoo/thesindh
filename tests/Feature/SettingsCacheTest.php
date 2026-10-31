<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Services\TableSchema;
use Illuminate\Database\Events\MigrationsEnded;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Milestone 1.6: settings are read from one cached map, and schema checks run once per table per request.
 */
class SettingsCacheTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_are_read_with_one_query_and_saved_values_show_at_once(): void
    {
        GlobalSetting::setSetting('site_name', 'Old name');
        GlobalSetting::setSetting('contact_email', 'info@example.com');

        DB::enableQueryLog();
        GlobalSetting::getSetting('site_name');
        GlobalSetting::getSetting('contact_email');
        GlobalSetting::getSetting('missing', 'fallback');
        $settingsQueries = collect(DB::getQueryLog())->filter(fn ($q) => str_contains($q['query'], 'global_settings'));
        DB::disableQueryLog();

        expect($settingsQueries)->toHaveCount(1);

        GlobalSetting::setSetting('site_name', 'New name');
        expect(GlobalSetting::getSetting('site_name'))->toBe('New name')
            ->and(GlobalSetting::getSetting('missing', 'fallback'))->toBe('fallback');
    }

    public function test_migrations_clear_the_cached_settings(): void
    {
        GlobalSetting::setSetting('site_name', 'Before');
        GlobalSetting::getSetting('site_name');

        DB::table('global_settings')->where('key', 'site_name')->update(['value' => 'Changed by a migration']);
        event(new MigrationsEnded('up'));

        expect(GlobalSetting::getSetting('site_name'))->toBe('Changed by a migration');
    }

    public function test_table_checks_query_each_table_once(): void
    {
        DB::enableQueryLog();
        TableSchema::hasTable('users');
        TableSchema::hasTable('no_such_table');
        $firstLook = count(DB::getQueryLog());

        $results = [
            TableSchema::hasTable('users'),
            TableSchema::hasColumn('users', 'EMAIL'),
            TableSchema::hasColumn('users', 'nonexistent'),
            TableSchema::hasTable('no_such_table'),
        ];
        $repeatLook = count(DB::getQueryLog()) - $firstLook;
        DB::disableQueryLog();

        expect($results)->toBe([true, true, false, false])
            ->and($repeatLook)->toBe(0);
    }
}
