<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel fresh
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== FORCE FRESH SERVICE TEST ===\n";

try {
    // Force flush all singletons
    $app->flush();

    echo "1. Testing direct isRtl method call...\n";

    // Create a completely new service outside of container
    $service = new \App\Services\TranslationService();

    echo "2. Testing database query directly...\n";
    $language = \App\Models\Language::where('code', 'ar')->first();
    if ($language) {
        echo "Arabic language: RTL=" . var_export($language->is_rtl, true) . " (type: " . gettype($language->is_rtl) . ")\n";
    }

    echo "\n3. Switching to Arabic...\n";
    $result = $service->switchLanguage('ar');
    echo "Switch result: " . ($result ? 'true' : 'false') . "\n";

    echo "\n4. Getting current language...\n";
    $current = $service->getCurrentLanguage();
    if ($current) {
        echo "Current: {$current->code}, RTL=" . var_export($current->is_rtl, true) . "\n";
    }

    echo "\n5. About to call isRtl() - should show debug output...\n";
    $rtl = $service->isRtl();
    echo "Final RTL result: " . ($rtl ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
