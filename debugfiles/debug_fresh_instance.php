<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== FRESH INSTANCE RTL DEBUG ===\n";

try {
    // Force a fresh instance instead of using app() which might cache
    $service = new \App\Services\TranslationService();

    // Switch to Arabic
    echo "Switching to Arabic...\n";
    $switched = $service->switchLanguage('ar');
    echo "Switch result: " . ($switched ? 'Success' : 'Failed') . "\n";

    $currentLang = $service->getCurrentLanguage();
    echo "Current language: " . ($currentLang ? $currentLang->code : 'null') . "\n";

    if ($currentLang) {
        echo "Language ID: {$currentLang->id}\n";
        echo "Language Code: {$currentLang->code}\n";
        echo "Language is_rtl raw: " . var_export($currentLang->is_rtl, true) . "\n";
        echo "Language is_rtl type: " . gettype($currentLang->is_rtl) . "\n";

        // Call the actual method - this should trigger our debug output
        echo "\nCalling isRtl() method...\n";
        $methodResult = $service->isRtl();
        echo "Method result: " . ($methodResult ? 'true' : 'false') . "\n";

        // Test with explicit code
        echo "\nCalling isRtl('ar') method...\n";
        $explicitResult = $service->isRtl('ar');
        echo "Explicit 'ar' result: " . ($explicitResult ? 'true' : 'false') . "\n";
    }

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
    echo "Trace:\n" . $e->getTraceAsString() . "\n";
}
