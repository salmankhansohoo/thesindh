<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Font;

// Test the enhanced CSS generation with converted files
try {
    $font = Font::first();
    if (!$font) {
        echo "No fonts found in database.\n";
        exit;
    }

    echo "Testing enhanced CSS generation for font: {$font->name}\n";
    echo "Has web font variants: " . ($font->hasWebFontVariants() ? 'Yes' : 'No') . "\n";
    echo "Web font variants: " . json_encode($font->getWebFontVariants()) . "\n";

    echo "\n--- Standard CSS Rule ---\n";
    echo $font->generateCssRule();

    echo "\n--- Enhanced CSS Rule (with web fonts) ---\n";
    echo $font->generateEnhancedCssRule();

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Trace: " . $e->getTraceAsString() . "\n";
}
