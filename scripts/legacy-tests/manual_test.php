<?php

use App\Models\Language;

echo "=== Manual Step-by-Step Test ===\n";

echo "\n1. Test Language::where('is_default', true)->first():\n";
$default = Language::where('is_default', true)->first();
echo "Result: " . ($default ? $default->name . " ({$default->code})" : 'None') . "\n";

echo "\n2. Test Language::where('code', 'en')->where('is_active', true)->first():\n";
$english = Language::where('code', 'en')->where('is_active', true)->first();
echo "Result: " . ($english ? $english->name . " ({$english->code})" : 'None') . "\n";

echo "\n3. Test what happens when we manually simulate the constructor:\n";
$langCode = null;

// Simulate: no request lang
echo "Request lang: null\n";

// Simulate: no session
echo "Session locale: null\n";

// This should make $langCode remain null, so we should get default
echo "LangCode after checks: " . ($langCode ?: 'null') . "\n";

if ($langCode) {
    $testLang = Language::where('code', $langCode)->where('is_active', true)->first();
    echo "Language from langCode: " . ($testLang ? $testLang->name : 'None') . "\n";
} else {
    echo "No langCode, getting default...\n";
    $testLang = Language::where('is_default', true)->first();
    echo "Default language: " . ($testLang ? $testLang->name . " ({$testLang->code})" : 'None') . "\n";
}

echo "\n=== Manual Test Complete ===\n";
