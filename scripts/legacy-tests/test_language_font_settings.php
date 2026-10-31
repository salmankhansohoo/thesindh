<?php

require_once __DIR__ . '/vendor/autoload.php';

// Load Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Language;
use App\Services\FontService;

echo "=== LANGUAGE FONT SETTINGS TEST ===\n\n";

// Test 1: Check if new fields exist
echo "1. Testing Language Model Fields:\n";
$language = Language::first();
if ($language) {
    echo "   ✓ Language found: {$language->name}\n";

    $fillable = $language->getFillable();
    $fontFields = [
        'frontend_font_family',
        'frontend_body_font_family',
        'frontend_heading_font_family'
    ];

    foreach ($fontFields as $field) {
        if (in_array($field, $fillable)) {
            echo "   ✓ Field '{$field}' is fillable\n";
        } else {
            echo "   ❌ Field '{$field}' is NOT fillable\n";
        }
    }

    // Check if database columns exist
    try {
        $attributes = $language->getAttributes();
        foreach ($fontFields as $field) {
            if (array_key_exists($field, $attributes)) {
                echo "   ✓ Column '{$field}' exists in database\n";
            } else {
                echo "   ❌ Column '{$field}' does NOT exist in database\n";
            }
        }
    } catch (Exception $e) {
        echo "   ❌ Error checking database columns: " . $e->getMessage() . "\n";
    }
}

echo "\n2. Testing FontService Language Methods:\n";
$fontService = new FontService();

// Test language-specific font methods
$testLanguageCode = 'en';
try {
    $defaultFont = $fontService->getLanguageFontFamily($testLanguageCode, 'default');
    $bodyFont = $fontService->getLanguageFontFamily($testLanguageCode, 'body');
    $headingFont = $fontService->getLanguageFontFamily($testLanguageCode, 'heading');

    echo "   ✓ getLanguageFontFamily() methods work\n";
    echo "     - Default: {$defaultFont}\n";
    echo "     - Body: {$bodyFont}\n";
    echo "     - Heading: {$headingFont}\n";
} catch (Exception $e) {
    echo "   ❌ Error in language font methods: " . $e->getMessage() . "\n";
}

// Test CSS generation
try {
    $languageCss = $fontService->generateLanguageFontCss();
    echo "   ✓ generateLanguageFontCss() works\n";
    if (strlen($languageCss) > 50) {
        echo "     CSS length: " . strlen($languageCss) . " characters\n";
    } else {
        echo "     CSS content: " . trim($languageCss) . "\n";
    }
} catch (Exception $e) {
    echo "   ❌ Error generating language CSS: " . $e->getMessage() . "\n";
}

echo "\n3. Testing Frontend Active Languages:\n";
$frontendLanguages = Language::where('is_frontend_active', true)->get();
echo "   ✓ Frontend active languages: " . $frontendLanguages->count() . "\n";

foreach ($frontendLanguages as $lang) {
    echo "     - {$lang->name} ({$lang->code})";
    if ($lang->frontend_font_family) {
        echo " - Default Font: {$lang->frontend_font_family}";
    }
    if ($lang->is_frontend_default) {
        echo " [DEFAULT]";
    }
    echo "\n";
}

echo "\n4. Testing Language Font Settings Retrieval:\n";
foreach ($frontendLanguages->take(2) as $lang) {
    try {
        $settings = $fontService->getLanguageFontSettings($lang->code);
        echo "   ✓ Settings for {$lang->name}:\n";
        echo "     - Default: {$settings['default_font_family']}\n";
        echo "     - Body: {$settings['body_font_family']}\n";
        echo "     - Heading: {$settings['heading_font_family']}\n";
    } catch (Exception $e) {
        echo "   ❌ Error getting settings for {$lang->name}: " . $e->getMessage() . "\n";
    }
}

echo "\n=== TEST COMPLETE ===\n";
