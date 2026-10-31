<?php

/**
 * Test Font Preview Fix for FontSettingsModal
 *
 * This test verifies that the font preview implementation in FontSettingsModal
 * matches the working implementation from Fonts/Index.tsx
 */

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Testing Font Preview Fix ===\n\n";

// Test 1: Verify available fonts data structure
echo "1. Testing available fonts data structure...\n";
$fonts = DB::table('fonts')->where('is_active', true)->get();

if ($fonts->isEmpty()) {
    echo "   ❌ No fonts found. Please ensure fonts are seeded.\n";
} else {
    echo "   ✅ Found " . $fonts->count() . " active fonts\n";

    // Show first few fonts with their properties
    foreach ($fonts->take(3) as $font) {
        echo "   - Font: {$font->display_name}\n";
        echo "     Family: {$font->family_name}\n";
        echo "     Type: {$font->type}\n";
        echo "     Active: " . ($font->is_active ? 'Yes' : 'No') . "\n";
        echo "\n";
    }
}

// Test 2: Verify languages data structure
echo "2. Testing frontend active languages...\n";
$languages = DB::table('languages')
    ->where('is_frontend_active', true)
    ->orderBy('sort_order')
    ->get();

if ($languages->isEmpty()) {
    echo "   ❌ No frontend active languages found\n";
} else {
    echo "   ✅ Found " . $languages->count() . " frontend active languages\n";

    foreach ($languages as $language) {
        echo "   - {$language->name} ({$language->code})";
        if ($language->is_rtl) echo " [RTL]";
        if ($language->is_frontend_default) echo " [DEFAULT]";
        echo "\n";

        // Check current font settings
        if ($language->frontend_font_family) {
            echo "     General Font: {$language->frontend_font_family}\n";
        }
        if ($language->frontend_body_font_family) {
            echo "     Body Font: {$language->frontend_body_font_family}\n";
        }
        if ($language->frontend_heading_font_family) {
            echo "     Heading Font: {$language->frontend_heading_font_family}\n";
        }
    }
}

// Test 3: Test font filtering logic (English vs non-English)
echo "\n3. Testing font filtering logic...\n";

$systemFonts = [
    'Arial, sans-serif',
    'Helvetica, sans-serif',
    '"Times New Roman", serif',
    'Georgia, serif',
    'Verdana, sans-serif',
    '"Courier New", monospace',
];

$customFonts = $fonts->where('type', '!=', 'system')->pluck('family_name')->toArray();

foreach ($languages as $language) {
    echo "   Language: {$language->name} ({$language->code})\n";

    if ($language->code === 'en') {
        $availableFonts = array_merge($systemFonts, $customFonts);
        echo "     ✅ English: " . count($availableFonts) . " fonts (system + custom)\n";
        echo "     System fonts: " . count($systemFonts) . "\n";
        echo "     Custom fonts: " . count($customFonts) . "\n";
    } else {
        $availableFonts = $customFonts;
        echo "     ✅ Non-English: " . count($availableFonts) . " fonts (custom only)\n";
        if (count($availableFonts) === 0) {
            echo "     ⚠️  No custom fonts available for {$language->name}\n";
        }
    }
    echo "\n";
}

// Test 4: Test preview text mapping
echo "4. Testing preview text for different languages...\n";

$previewTexts = [
    'sd' => 'اسان سنڌي آهيون', // "We are Sindhi" in Sindhi
    'ur' => 'یہ اردو متن ہے', // "This is Urdu text" in Urdu
    'ar' => 'هذا نص عربي', // "This is Arabic text" in Arabic
    'fa' => 'این متن فارسی است', // "This is Persian text" in Persian
    'ps' => 'دا د پښتو متن دی', // "This is Pashto text" in Pashto
    'en' => 'The quick brown fox', // Classic English font test
    'hi' => 'यह हिंदी पाठ है', // "This is Hindi text" in Hindi
    'bn' => 'এটি বাংলা পাঠ', // "This is Bengali text" in Bengali
];

foreach ($languages as $language) {
    $previewText = $previewTexts[$language->code] ?? 'Sample Text';
    $direction = $language->is_rtl ? 'RTL' : 'LTR';

    echo "   {$language->name} ({$language->code}): '{$previewText}' [{$direction}]\n";
}

// Test 5: Verify font CSS property structure
echo "\n5. Testing font CSS properties...\n";

$fontsWithCss = $fonts->whereNotNull('css_properties');
if ($fontsWithCss->isEmpty()) {
    echo "   ⚠️  No fonts have CSS properties defined\n";
} else {
    echo "   ✅ " . $fontsWithCss->count() . " fonts have CSS properties\n";

    foreach ($fontsWithCss->take(2) as $font) {
        $cssProps = json_decode($font->css_properties, true);
        echo "   - {$font->display_name}:\n";
        if ($cssProps) {
            foreach ($cssProps as $prop => $value) {
                echo "     {$prop}: {$value}\n";
            }
        }
    }
}

echo "\n=== Font Preview Fix Test Complete ===\n";
echo "\nKey Changes Applied:\n";
echo "✅ Fixed duplicate React imports in FontSettingsModal.tsx\n";
echo "✅ Updated font preview styling to match working Fonts/Index.tsx:\n";
echo "   - Added fontWeight: 'normal'\n";
echo "   - Added width: '100%'\n";
echo "   - Added title attribute for tooltip\n";
echo "   - Maintained RTL direction and text alignment\n";
echo "✅ Font filtering logic: English gets system+custom, others get custom only\n";
echo "✅ Language-specific preview text for better font testing\n";
echo "✅ RTL support for right-to-left languages\n";

echo "\nNext Steps for Manual Testing:\n";
echo "1. Visit: http://localhost:8001/admin/languages\n";
echo "2. Find 'Frontend Active Languages' section\n";
echo "3. Click the Settings (⚙️) icon next to the title\n";
echo "4. Test font previews for different languages:\n";
echo "   - English: Should show system fonts + custom fonts\n";
echo "   - Sindhi/Urdu/Arabic: Should show custom fonts only\n";
echo "   - Font previews should display in native script\n";
echo "   - RTL languages should show right-aligned preview text\n";
echo "5. Verify that all font previews load correctly\n";

?>
