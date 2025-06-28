<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== DIRECT METHOD TEST ===\n";

try {
    echo "1. Testing database query directly...\n";
    $language = \App\Models\Language::where('code', 'ar')->first();
    if ($language) {
        echo "Arabic language: RTL=" . var_export($language->is_rtl, true) . " (type: " . gettype($language->is_rtl) . ")\n";
    }

    echo "\n2. Testing simple method call...\n";
    // Let me manually replicate the isRtl method logic here
    if ($language) {
        $result = (bool) $language->is_rtl;
        echo "Manual boolean cast result: " . var_export($result, true) . "\n";
        echo "Direct comparison with true: " . ($language->is_rtl === true ? 'equal' : 'not equal') . "\n";
        echo "Direct comparison with 1: " . ($language->is_rtl === 1 ? 'equal' : 'not equal') . "\n";
        echo "Loosely equals true: " . ($language->is_rtl == true ? 'equal' : 'not equal') . "\n";
    }

    echo "\n3. Let me examine the actual column type in database...\n";
    // Check what the database actually stores
    $rawResult = \DB::select("SELECT code, is_rtl FROM languages WHERE code = 'ar'");
    if (!empty($rawResult)) {
        $row = $rawResult[0];
        echo "Raw database value: is_rtl=" . var_export($row->is_rtl, true) . " (type: " . gettype($row->is_rtl) . ")\n";
    }

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
