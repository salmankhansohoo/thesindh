<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\DB;

// Create application instance
$app = new Application(realpath(__DIR__));

// Load configuration
$app->singleton(
    \Illuminate\Contracts\Http\Kernel::class,
    \App\Http\Kernel::class
);

$app->singleton(
    \Illuminate\Contracts\Console\Kernel::class,
    \App\Console\Kernel::class
);

$app->singleton(
    \Illuminate\Contracts\Debug\ExceptionHandler::class,
    \App\Exceptions\Handler::class
);

// Bootstrap the application
$kernel = $app->make(\Illuminate\Contracts\Http\Kernel::class);

// Load configuration
$app->loadEnvironmentFrom('.env');
$app['config']->set('database.default', 'sqlite');
$app['config']->set('database.connections.sqlite.database', database_path('database.sqlite'));

// Boot the application
$app->boot();

echo "=== Testing Current Language Fix ===\n";

// Test 1: Check database default language
echo "\n1. Database Default Language:\n";
$defaultLang = DB::table('languages')->where('is_default', true)->first();
echo "Default Language: " . ($defaultLang ? $defaultLang->name . " ({$defaultLang->code})" : 'None') . "\n";
echo "Is RTL: " . ($defaultLang && $defaultLang->is_rtl ? 'Yes' : 'No') . "\n";

// Test 2: Test TranslationService with fresh session
echo "\n2. Testing TranslationService without session:\n";
$translationService = new \App\Services\TranslationService();
$currentLang = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang ? $currentLang->name . " ({$currentLang->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

// Test 3: Simulate session with Sindhi
echo "\n3. Testing TranslationService with session set to Sindhi:\n";
session(['locale' => 'sd']);
$currentLang2 = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang2 ? $currentLang2->name . " ({$currentLang2->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

// Test 4: Simulate session with English
echo "\n4. Testing TranslationService with session set to English:\n";
session(['locale' => 'en']);
$currentLang3 = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang3 ? $currentLang3->name . " ({$currentLang3->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

echo "\n=== Test Complete ===\n";
