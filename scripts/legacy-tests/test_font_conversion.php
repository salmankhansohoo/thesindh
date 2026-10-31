<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Services\FontConversionService;
use App\Models\Font;

// Test the FontConversionService
try {
    $conversionService = new FontConversionService();
    echo "FontConversionService instantiated successfully.\n";

    // Check if we can get a font from the database
    $font = Font::first();
    if ($font) {
        echo "Found font: {$font->name} at {$font->file_path}\n";

        // Check if the font file exists
        $fullPath = public_path($font->file_path);
        if (file_exists($fullPath)) {
            echo "Font file exists at: {$fullPath}\n";            // Test conversion by temporarily enabling auto_convert_to_webfont
            $font->auto_convert_to_webfont = true;
            echo "Enabled auto_convert_to_webfont for testing.\n";

            if ($font->needsConversion()) {
                echo "Font now needs conversion. Testing conversion...\n";

                try {
                    // Get the correct file path for conversion
                    $inputPath = public_path($font->file_path);
                    $result = $conversionService->convertFont($inputPath, ['woff', 'woff2']);

                    if (!empty($result)) {
                        echo "Conversion successful!\n";
                        echo "Converted files: " . json_encode($result) . "\n";

                        // Update the font with conversion data
                        $font->font_variants = ['woff', 'woff2'];
                        $font->converted_files = $result;
                        $font->last_converted_at = now();
                        $font->save();
                        echo "Font record updated with conversion data.\n";
                    } else {
                        echo "Conversion returned empty result.\n";
                    }
                } catch (Exception $e) {
                    echo "Conversion error: " . $e->getMessage() . "\n";
                }
            } else {
                echo "Font still doesn't need conversion.\n";
            }

        } else {
            echo "Font file does not exist at: {$fullPath}\n";
        }
    } else {
        echo "No fonts found in database.\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Trace: " . $e->getTraceAsString() . "\n";
}
