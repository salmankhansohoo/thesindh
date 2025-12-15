<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel application
$app = require_once 'bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Font;
use App\Services\FontConversionService;

try {
    echo "=== Font Conversion Test ===\n\n";

    // Get a font to test with
    $font = Font::find(2); // MB Sarem Ali Hassan Mallah
    if (!$font) {
        echo "❌ Font not found\n";
        exit(1);
    }

    echo "📝 Testing font: {$font->name}\n";
    echo "📂 File path: {$font->file_path}\n";

    // Check if file exists
    $inputPath = public_path($font->file_path);
    echo "📍 Full path: {$inputPath}\n";

    if (!file_exists($inputPath)) {
        echo "❌ Font file does not exist at: {$inputPath}\n";
        exit(1);
    }

    echo "✅ Font file exists\n";
    echo "📏 File size: " . formatBytes(filesize($inputPath)) . "\n\n";

    // Test the conversion service
    echo "🔄 Testing font conversion...\n";
    $conversionService = new FontConversionService();

    $outputDir = storage_path('app/public/fonts/converted');
    if (!file_exists($outputDir)) {
        mkdir($outputDir, 0755, true);
        echo "📁 Created output directory: {$outputDir}\n";
    }

    $convertedFiles = $conversionService->convertFont($inputPath, ['woff', 'woff2']);

    echo "✅ Font conversion completed!\n";
    echo "📦 Converted files:\n";

    foreach ($convertedFiles as $format => $info) {
        echo "  - {$format}: {$info['path']} (" . formatBytes($info['size']) . ")\n";
    }

    // Update the font record
    $font->update([
        'font_variants' => ['woff', 'woff2'],
        'converted_files' => $convertedFiles,
        'last_converted_at' => now(),
    ]);

    echo "\n✅ Font record updated in database\n";
    echo "🎉 Test completed successfully!\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
    echo "📍 File: " . $e->getFile() . "\n";
    echo "📍 Line: " . $e->getLine() . "\n";
    exit(1);
}

function formatBytes($size, $precision = 2) {
    $units = array('B', 'KB', 'MB', 'GB', 'TB');

    for ($i = 0; $size > 1024 && $i < count($units) - 1; $i++) {
        $size /= 1024;
    }

    return round($size, $precision) . ' ' . $units[$i];
}
