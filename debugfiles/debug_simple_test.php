<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== SIMPLE DEBUG TEST ===\n";

try {
    echo "1. Testing database connection...\n";
    $language = \App\Models\Language::where('code', 'ar')->first();
    if ($language) {
        echo "Found Arabic language: ID={$language->id}, Code={$language->code}, RTL=" . var_export($language->is_rtl, true) . "\n";
    } else {
        echo "No Arabic language found!\n";
    }

    echo "\n2. Testing service creation...\n";
    $service = new \App\Services\TranslationService();
    echo "Service created successfully\n";

    echo "\n3. Testing getCurrentLanguage...\n";
    $current = $service->getCurrentLanguage();
    if ($current) {
        echo "Current language: {$current->code}\n";
    } else {
        echo "No current language\n";
    }

    echo "\n4. Testing switchLanguage...\n";
    $result = $service->switchLanguage('ar');
    echo "Switch result: " . ($result ? 'true' : 'false') . "\n";

    echo "\n5. Testing isRtl...\n";
    $rtl = $service->isRtl();
    echo "RTL result: " . ($rtl ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
