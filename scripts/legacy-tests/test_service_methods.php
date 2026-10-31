<?php

require_once __DIR__ . '/vendor/autoload.php';

// Fresh bootstrap
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== SERVICE METHOD VERIFICATION ===\n";

try {
    $service = app(\App\Services\TranslationService::class);

    echo "1. Testing custom method:\n";
    $result = $service->testMethod();
    echo "   Result: {$result}\n";

    echo "\n2. Testing isRtl method:\n";
    $rtl = $service->isRtl('ar');
    echo "   Result: " . ($rtl ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
