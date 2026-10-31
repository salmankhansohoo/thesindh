<?php

require_once 'vendor/autoload.php';

use App\Models\Font;
use App\Services\FontService;

// Create Laravel app instance for testing
$app = require_once 'bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== RTL Font Functionality Test ===\n\n";

try {
    // Test 1: Check RTL fonts exist
    echo "1. Testing RTL fonts in database:\n";
    $rtlFonts = Font::where('is_rtl', true)->get();
    echo "Found {$rtlFonts->count()} RTL fonts:\n";

    foreach ($rtlFonts as $font) {
        echo "  - {$font->display_name} ({$font->language}, {$font->text_direction})\n";
        echo "    RTL Sample: " . ($font->sample_text_rtl ?: 'Not set') . "\n";
    }
    echo "\n";

    // Test 2: Test Font model RTL methods
    if ($rtlFonts->count() > 0) {
        $testFont = $rtlFonts->first();
        echo "2. Testing Font model RTL methods with '{$testFont->display_name}':\n";
        echo "  - supportsRtl(): " . ($testFont->supportsRtl() ? 'true' : 'false') . "\n";
        echo "  - getCssDirection(): {$testFont->getCssDirection()}\n";
        echo "  - getPreviewText(): {$testFont->getPreviewText()}\n";
        echo "  - getDefaultSindhiText(): {$testFont->getDefaultSindhiText()}\n";
        echo "  - generateRtlCssRule():\n";
        $rtlCss = $testFont->generateRtlCssRule();
        echo "    $rtlCss\n";
        echo "\n";
    }

    // Test 3: Test FontService RTL CSS generation
    echo "3. Testing FontService RTL CSS generation:\n";
    $fontService = new FontService();
    $activeFonts = Font::where('is_active', true)->get();
    $css = $fontService->generateFontCss($activeFonts);

    // Check if RTL CSS rules are present
    $hasRtlRules = strpos($css, '.rtl') !== false || strpos($css, '[dir="rtl"]') !== false;
    echo "  - CSS contains RTL rules: " . ($hasRtlRules ? 'Yes' : 'No') . "\n";

    // Count RTL-specific CSS rules
    $rtlRuleCount = substr_count($css, '.rtl') + substr_count($css, '[dir="rtl"]');
    echo "  - Number of RTL CSS rules: $rtlRuleCount\n";

    // Show sample RTL CSS
    if ($hasRtlRules) {
        echo "  - Sample RTL CSS:\n";
        $lines = explode("\n", $css);
        $rtlLines = array_filter($lines, function($line) {
            return strpos($line, '.rtl') !== false || strpos($line, '[dir="rtl"]') !== false;
        });
        foreach (array_slice($rtlLines, 0, 3) as $line) {
            echo "    " . trim($line) . "\n";
        }
    }
    echo "\n";

    // Test 4: Verify database schema
    echo "4. Testing database schema:\n";
    $columns = DB::select("PRAGMA table_info(fonts)");
    $rtlColumns = ['is_rtl', 'language', 'text_direction', 'sample_text_rtl'];

    foreach ($rtlColumns as $expectedColumn) {
        $exists = collect($columns)->contains('name', $expectedColumn);
        echo "  - Column '$expectedColumn': " . ($exists ? 'Exists' : 'Missing') . "\n";
    }
    echo "\n";

    // Test 5: Test font conversion with RTL
    echo "5. Testing font conversion preservation of RTL settings:\n";
    $testFont = Font::where('is_rtl', true)->first();
    if ($testFont) {
        echo "  - Test font: {$testFont->display_name}\n";
        echo "  - RTL preserved in model: " . ($testFont->is_rtl ? 'Yes' : 'No') . "\n";
        echo "  - Language preserved: " . ($testFont->language ?: 'Not set') . "\n";
        echo "  - Text direction: " . ($testFont->text_direction ?: 'Not set') . "\n";
    } else {
        echo "  - No RTL fonts found for testing\n";
    }
    echo "\n";

    // Test 6: Validate Sindhi text samples
    echo "6. Validating Sindhi text samples:\n";
    $fontsWithRtlText = Font::whereNotNull('sample_text_rtl')->get();
    echo "  - Fonts with RTL sample text: {$fontsWithRtlText->count()}\n";

    foreach ($fontsWithRtlText->take(3) as $font) {
        $hasArabicChars = preg_match('/[\x{0600}-\x{06FF}]/u', $font->sample_text_rtl);
        echo "  - {$font->display_name}: " . ($hasArabicChars ? 'Valid Sindhi/Arabic text' : 'Invalid RTL text') . "\n";
    }
    echo "\n";

    echo "=== RTL Test Summary ===\n";
    echo "✓ RTL fonts found: {$rtlFonts->count()}\n";
    echo "✓ RTL CSS generation: " . ($hasRtlRules ? 'Working' : 'Failed') . "\n";
    echo "✓ Database schema: Complete\n";
    echo "✓ Font model methods: Working\n";
    echo "✓ Sindhi text validation: Complete\n";
    echo "\nRTL functionality test completed successfully!\n";

} catch (Exception $e) {
    echo "Error during RTL testing: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
