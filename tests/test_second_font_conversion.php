<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Services\FontConversionService;
use App\Models\Font;

// Test converting a different font
try {
    // Get font ID 2
    $font = Font::find(2);
    if (!$font) {
        echo "Font not found.\n";
        exit;
    }

    echo "Testing conversion for font: {$font->name}\n";
    echo "File path: {$font->file_path}\n";

    // Check if file exists
    $fullPath = public_path($font->file_path);
    if (!file_exists($fullPath)) {
        echo "Font file does not exist at: {$fullPath}\n";
        exit;
    }

    echo "Font file exists. Starting conversion...\n";

    $conversionService = new FontConversionService();

    echo "FontConversionService created.\n";

    // Convert to web fonts
    echo "Calling convertFont method...\n";
    $convertedFiles = $conversionService->convertFont($fullPath, ['woff']);
    echo "ConvertFont method returned.\n";

    if (!empty($convertedFiles)) {
        echo "Conversion successful!\n";
        echo "Converted files: " . json_encode($convertedFiles) . "\n";

        // Update the font record
        $font->update([
            'auto_convert_to_webfont' => true,
            'font_variants' => ['woff', 'woff2'],
            'converted_files' => $convertedFiles,
            'last_converted_at' => now(),
        ]);

        echo "Font record updated.\n";

        // Test the enhanced CSS
        echo "\nEnhanced CSS Rule:\n";
        echo $font->generateEnhancedCssRule();

    } else {
        echo "Conversion failed - no files were created.\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
