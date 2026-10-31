<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use App\Models\Font;
use App\Jobs\ConvertFontJob;
use App\Http\Controllers\Admin\FontController;

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$request = Request::capture();
$response = $kernel->handle($request);

echo "🧪 Testing Background Font Conversion System\n";
echo "==========================================\n\n";

// Test 1: Get a font for testing
echo "1. Finding test font...\n";
$font = Font::where('type', 'local')->first();

if (!$font) {
    echo "❌ No fonts found. Please add a font first.\n";
    exit(1);
}

echo "✅ Found font: {$font->display_name}\n";
echo "   - Type: {$font->type}\n";
echo "   - File path: {$font->file_path}\n";
echo "   - Current status: " . ($font->conversion_status ?? 'idle') . "\n\n";

// Test 2: Check conversion capabilities
echo "2. Checking conversion capabilities...\n";
$controller = new FontController();

try {
    $capabilities = $controller->conversionCapabilities();
    $capData = $capabilities->getData(true);

    echo "✅ Conversion capabilities:\n";
    echo "   - Python available: " . ($capData['python_available'] ? 'Yes' : 'No') . "\n";
    echo "   - FontTools available: " . ($capData['fonttools_available'] ? 'Yes' : 'No') . "\n";
    echo "   - Brotli available: " . ($capData['brotli_available'] ? 'Yes' : 'No') . "\n";
    echo "   - PHP Font Library available: " . ($capData['php_font_lib_available'] ? 'Yes' : 'No') . "\n\n";
} catch (Exception $e) {
    echo "❌ Error checking capabilities: " . $e->getMessage() . "\n\n";
}

// Test 3: Test background conversion job dispatch
echo "3. Testing background conversion job dispatch...\n";

try {
    // Reset font status
    $font->update([
        'conversion_status' => 'idle',
        'conversion_started_at' => null,
        'conversion_completed_at' => null,
        'conversion_error' => null
    ]);

    // Dispatch conversion job
    ConvertFontJob::dispatch($font, ['woff', 'woff2'], 1);

    echo "✅ Background conversion job dispatched successfully!\n";
    echo "   - Font ID: {$font->id}\n";
    echo "   - Formats: WOFF, WOFF2\n";
    echo "   - Job queued for background processing\n\n";
} catch (Exception $e) {
    echo "❌ Error dispatching job: " . $e->getMessage() . "\n\n";
}

// Test 4: Monitor conversion status
echo "4. Monitoring conversion status (will check for 30 seconds)...\n";

$startTime = time();
$timeout = 30; // 30 seconds timeout
$lastStatus = '';

while ((time() - $startTime) < $timeout) {
    // Refresh font from database
    $font->refresh();
    $currentStatus = $font->conversion_status ?? 'idle';

    if ($currentStatus !== $lastStatus) {
        echo "   Status changed: {$lastStatus} → {$currentStatus}\n";
        $lastStatus = $currentStatus;

        if ($font->conversion_started_at) {
            echo "   Started at: {$font->conversion_started_at}\n";
        }

        if ($font->conversion_error) {
            echo "   Error: {$font->conversion_error}\n";
        }
    }

    // Check if conversion completed or failed
    if (in_array($currentStatus, ['completed', 'failed'])) {
        break;
    }

    // Wait 2 seconds before next check
    sleep(2);
    echo ".";
}

echo "\n\n";

// Test 5: Check final results
echo "5. Final conversion results...\n";
$font->refresh();

echo "   Final status: " . ($font->conversion_status ?? 'idle') . "\n";

if ($font->conversion_completed_at) {
    echo "   Completed at: {$font->conversion_completed_at}\n";
}

if ($font->conversion_error) {
    echo "   Error message: {$font->conversion_error}\n";
}

if ($font->converted_files && is_array($font->converted_files)) {
    echo "   Converted files:\n";
    foreach ($font->converted_files as $format => $path) {
        $fullPath = storage_path('app/public/' . $path);
        $exists = file_exists($fullPath);
        $size = $exists ? filesize($fullPath) : 0;
        echo "     - {$format}: {$path} (" . ($exists ? number_format($size / 1024, 2) . " KB" : "NOT FOUND") . ")\n";
    }
} else {
    echo "   No converted files found\n";
}

// Test 6: Test status polling endpoint
echo "\n6. Testing status polling endpoint...\n";

try {
    $statusResponse = $controller->conversionStatus($font);
    $statusData = $statusResponse->getData(true);

    echo "✅ Status polling endpoint working:\n";
    echo "   - Status: {$statusData['status']}\n";
    echo "   - Message: " . ($statusData['message'] ?? 'N/A') . "\n";

    if (isset($statusData['converted_files'])) {
        echo "   - Converted files count: " . count($statusData['converted_files']) . "\n";
    }
} catch (Exception $e) {
    echo "❌ Error testing status endpoint: " . $e->getMessage() . "\n";
}

echo "\n🎉 Background conversion system test completed!\n";
echo "=============================================\n";

// Show summary
echo "\nSUMMARY:\n";
echo "--------\n";
echo "Font: {$font->display_name}\n";
echo "Final Status: " . ($font->conversion_status ?? 'idle') . "\n";
echo "Conversion Success: " . ($font->conversion_status === 'completed' ? 'YES' : 'NO') . "\n";

if ($font->converted_files) {
    echo "Formats Generated: " . implode(', ', array_keys($font->converted_files)) . "\n";
}

$totalTime = time() - $startTime;
echo "Total Test Time: {$totalTime} seconds\n";
