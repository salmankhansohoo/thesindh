<?php

require_once __DIR__ . '/vendor/autoload.php';

// Fresh bootstrap
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== FRESH SESSION RTL TEST ===\n";

try {
    echo "Testing with fresh service instance...\n";

    // Get service through container (fresh)
    $service = app(\App\Services\TranslationService::class);

    echo "1. Switch to Arabic:\n";
    $switched = $service->switchLanguage('ar');
    echo "   Switched: " . ($switched ? 'Yes' : 'No') . "\n";

    $current = $service->getCurrentLanguage();
    if ($current) {
        echo "   Current: {$current->code}\n";
        echo "   RTL field: " . var_export($current->is_rtl, true) . "\n";

        echo "2. Test isRtl() method:\n";
        $rtl = $service->isRtl();
        echo "   Result: " . ($rtl ? 'true' : 'false') . "\n";

        echo "3. Test isRtl('ar') explicit:\n";
        $rtlExplicit = $service->isRtl('ar');
        echo "   Result: " . ($rtlExplicit ? 'true' : 'false') . "\n";

        echo "4. Test direction:\n";
        $direction = $service->getDirection();
        echo "   Direction: {$direction}\n";
    }

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
