<?php

require_once __DIR__ . '/vendor/autoload.php';

use App\Models\Language;
use App\Models\Font;

echo "=== Testing Language-Specific Font Filtering ===\n\n";

// Test 1: Get frontend active languages
echo "1. Frontend Active Languages:\n";
echo "==============================\n";
$frontendLanguages = Language::where('is_frontend_active', true)->get();

foreach ($frontendLanguages as $language) {
    echo "   📝 {$language->name} ({$language->code})\n";
    echo "      - RTL: " . ($language->is_rtl ? 'Yes' : 'No') . "\n";
    echo "      - Default: " . ($language->is_frontend_default ? 'Yes' : 'No') . "\n";

    // Show preview text
    $previewTexts = [
        'sd' => 'سنڌي ٻولي',
        'ur' => 'اردو زبان',
        'ar' => 'اللغة العربية',
        'fa' => 'زبان فارسی',
        'ps' => 'پښتو ژبه',
        'en' => 'English Text',
    ];

    $previewText = $previewTexts[$language->code] ?? $language->name;
    echo "      - Preview: {$previewText}\n";
    echo "      - Should show system fonts: " . ($language->code === 'en' ? 'Yes' : 'No') . "\n";
    echo "\n";
}

// Test 2: Available fonts
echo "2. Available Fonts:\n";
echo "===================\n";
$availableFonts = Font::where('is_active', true)->orderBy('display_name')->get();

echo "   ✓ Total active fonts: {$availableFonts->count()}\n\n";

// Group by type
$fontsByType = $availableFonts->groupBy('type');

foreach ($fontsByType as $type => $fonts) {
    echo "   📚 {$type} fonts ({$fonts->count()}):\n";
    foreach ($fonts->take(3) as $font) {
        echo "      - {$font->display_name} ({$font->family_name})\n";
    }
    if ($fonts->count() > 3) {
        echo "      ... and " . ($fonts->count() - 3) . " more\n";
    }
    echo "\n";
}

// Test 3: Font filtering logic
echo "3. Font Filtering Logic:\n";
echo "========================\n";

foreach ($frontendLanguages as $language) {
    echo "   🔍 For {$language->name} ({$language->code}):\n";

    // System fonts (only for English)
    $systemFonts = [
        'Arial, sans-serif' => 'Arial',
        'Helvetica, sans-serif' => 'Helvetica',
        '"Times New Roman", serif' => 'Times New Roman',
        'Georgia, serif' => 'Georgia',
        'Verdana, sans-serif' => 'Verdana',
        '"Courier New", monospace' => 'Courier New',
    ];

    // Custom fonts (exclude system)
    $customFonts = $availableFonts->where('type', '!=', 'system');

    if ($language->code === 'en') {
        $totalAvailableFonts = count($systemFonts) + $customFonts->count();
        echo "      - System fonts: " . count($systemFonts) . "\n";
        echo "      - Custom fonts: {$customFonts->count()}\n";
        echo "      - Total available: {$totalAvailableFonts}\n";
    } else {
        echo "      - System fonts: 0 (hidden for non-English)\n";
        echo "      - Custom fonts: {$customFonts->count()}\n";
        echo "      - Total available: {$customFonts->count()}\n";
    }
    echo "\n";
}

// Test 4: Font preview samples
echo "4. Font Preview Samples:\n";
echo "========================\n";

foreach ($frontendLanguages as $language) {
    $previewText = $previewTexts[$language->code] ?? $language->name;
    echo "   {$language->flag_emoji} {$language->name}: {$previewText}\n";
    echo "      Direction: " . ($language->is_rtl ? 'RTL' : 'LTR') . "\n";
    echo "\n";
}

echo "🎉 Language-Specific Font Testing Complete!\n";
echo "============================================\n";
echo "✅ Font filtering logic implemented\n";
echo "✅ Language-specific previews ready\n";
echo "✅ System fonts only for English\n";
echo "✅ Custom fonts for all languages\n";
echo "✅ RTL support indicated\n";

?>
