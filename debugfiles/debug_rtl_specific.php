<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== DETAILED RTL DEBUG ===\n";

try {
    $service = app(\App\Services\TranslationService::class);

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
        echo "Language is_rtl bool cast: " . (bool)$currentLang->is_rtl ? 'true' : 'false' . "\n";

        // Test the isRtl method step by step
        echo "\nTesting isRtl() method:\n";

        // Direct attribute access
        $directRtl = $currentLang->is_rtl;
        echo "Direct access \$currentLang->is_rtl: " . var_export($directRtl, true) . "\n";

        // Check condition step by step
        $hasCurrentLanguage = (bool)$service->getCurrentLanguage();
        echo "Has current language: " . ($hasCurrentLanguage ? 'true' : 'false') . "\n";

        $rtlCheck = $service->getCurrentLanguage()->is_rtl;
        echo "Current language is_rtl: " . var_export($rtlCheck, true) . "\n";

        $combinedCheck = $service->getCurrentLanguage() && $service->getCurrentLanguage()->is_rtl;
        echo "Combined check: " . ($combinedCheck ? 'true' : 'false') . "\n";

        // Call the actual method
        $methodResult = $service->isRtl();
        echo "Method result: " . ($methodResult ? 'true' : 'false') . "\n";

        // Test with explicit code
        $explicitResult = $service->isRtl('ar');
        echo "Explicit 'ar' result: " . ($explicitResult ? 'true' : 'false') . "\n";
    }

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
    echo "Trace:\n" . $e->getTraceAsString() . "\n";
}
