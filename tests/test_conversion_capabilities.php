<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Services\FontConversionService;

// Test just the conversion service capabilities
try {
    $conversionService = new FontConversionService();

    echo "Testing conversion capabilities...\n";
    $capabilities = $conversionService->checkConversionCapabilities();
    echo "Capabilities: " . json_encode($capabilities) . "\n";

    echo "Testing options...\n";
    $options = $conversionService->getConversionOptions();
    echo "Options: " . json_encode($options) . "\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
