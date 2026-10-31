<?php

require_once 'vendor/autoload.php';

// Bootstrap Laravel
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Font;

// Test the convert endpoint through the FontController
try {
    $font = Font::first();
    if (!$font) {
        echo "No fonts found in database.\n";
        exit;
    }

    echo "Testing conversion endpoint for font: {$font->name}\n";
    echo "Font ID: {$font->id}\n";
    echo "Font type: {$font->type}\n";
    echo "File path: {$font->file_path}\n";
    echo "Current auto_convert_to_webfont: " . ($font->auto_convert_to_webfont ? 'true' : 'false') . "\n";
    echo "Current converted_files: " . json_encode($font->converted_files) . "\n";

    // Simulate the convert action directly
    $controller = new \App\Http\Controllers\Admin\FontController();

    // Enable auto conversion for testing
    $font->auto_convert_to_webfont = true;
    $font->save();

    echo "\nTesting conversion with formats: woff, woff2\n";

    // Create a fake request
    $request = new \Illuminate\Http\Request();
    $request->merge(['formats' => ['woff', 'woff2']]);

    // Set the current request
    app()->instance('request', $request);

    // Call the convert method
    $response = $controller->convert($font);

    echo "Conversion response: " . json_encode($response->getData()) . "\n";

    // Refresh the font data
    $font->refresh();
    echo "\nAfter conversion:\n";
    echo "Font variants: " . json_encode($font->font_variants) . "\n";
    echo "Converted files: " . json_encode($font->converted_files) . "\n";
    echo "Last converted at: " . $font->last_converted_at . "\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Trace: " . $e->getTraceAsString() . "\n";
}
