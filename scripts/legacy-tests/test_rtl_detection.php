<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== RTL DETECTION TEST ===\n";
echo "Testing Date: " . date('Y-m-d H:i:s') . "\n\n";

try {
    $service = app(\App\Services\TranslationService::class);

    echo "1. TESTING RTL DETECTION BY LANGUAGE CODE:\n";
    $testCodes = ['en', 'ar', 'ur', 'sd', 'hi'];

    foreach ($testCodes as $code) {
        $isRtl = $service->isRtl($code);
        $language = \App\Models\Language::where('code', $code)->first();
        $dbRtl = $language ? ($language->is_rtl ? 'Yes' : 'No') : 'N/A';
        echo "   {$code}: Method=" . ($isRtl ? 'Yes' : 'No') . ", DB={$dbRtl}\n";
    }

    echo "\n2. TESTING RTL DETECTION AFTER LANGUAGE SWITCHING:\n";
    foreach (['en', 'ur', 'ar', 'sd'] as $code) {
        $switched = $service->switchLanguage($code);
        if ($switched) {
            $currentLang = $service->getCurrentLanguage();
            $isRtl = $service->isRtl();
            $direction = $service->getDirection();
            echo "   Switched to {$code}: RTL=" . ($isRtl ? 'Yes' : 'No') . ", Direction={$direction}\n";
            echo "     Current language object RTL field: " . ($currentLang->is_rtl ? 'Yes' : 'No') . "\n";
            echo "     Current language ID: {$currentLang->id}, Code: {$currentLang->code}\n";
            echo "     Debug - direct check: " . ($currentLang && $currentLang->is_rtl ? 'Yes' : 'No') . "\n";
        } else {
            echo "   Failed to switch to {$code}\n";
        }
    }

    echo "\n3. TESTING HELPER FUNCTION:\n";
    foreach (['en', 'ar', 'ur'] as $code) {
        $helperRtl = is_rtl_language($code);
        echo "   is_rtl_language('{$code}'): " . ($helperRtl ? 'Yes' : 'No') . "\n";
    }

    echo "\n=== RTL TEST COMPLETED ===\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
