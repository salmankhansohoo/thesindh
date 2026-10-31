<?php

use App\Services\TranslationService;
use Illuminate\Support\Facades\DB;

// Test the getCurrentLanguage fix
echo "=== Testing Current Language Fix ===\n";

// Test 1: Check database default language
echo "\n1. Database Default Language:\n";
$defaultLang = DB::table('languages')->where('is_default', true)->first();
echo "Default Language: " . ($defaultLang ? $defaultLang->name . " ({$defaultLang->code})" : 'None') . "\n";
echo "Is RTL: " . ($defaultLang && $defaultLang->is_rtl ? 'Yes' : 'No') . "\n";

// Test 2: Test TranslationService without session
echo "\n2. Testing TranslationService without session:\n";
$translationService = new TranslationService();
$currentLang = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang ? $currentLang->name . " ({$currentLang->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

// Test 3: Simulate session with Sindhi
echo "\n3. Testing TranslationService with session set to Sindhi:\n";
session(['locale' => 'sd']);
$currentLang2 = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang2 ? $currentLang2->name . " ({$currentLang2->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

// Test 4: Simulate session with English
echo "\n4. Testing TranslationService with session set to English:\n";
session(['locale' => 'en']);
$currentLang3 = $translationService->getCurrentLanguage();
echo "Current Language: " . ($currentLang3 ? $currentLang3->name . " ({$currentLang3->code})" : 'None') . "\n";
echo "Is RTL: " . ($translationService->isRtl() ? 'Yes' : 'No') . "\n";

echo "\n=== Test Complete ===\n";
