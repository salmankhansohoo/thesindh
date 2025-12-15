<?php

use App\Services\TranslationService;
use Illuminate\Support\Facades\DB;

echo "=== Debugging getCurrentLanguage Fix ===\n";

// Test 1: Check database default language
echo "\n1. Database Default Language:\n";
$defaultLang = DB::table('languages')->where('is_default', true)->first();
echo "Default Language: " . ($defaultLang ? $defaultLang->name . " ({$defaultLang->code})" : 'None') . "\n";

// Test 2: Fresh TranslationService instance
echo "\n2. Fresh TranslationService (no session):\n";
$service1 = new TranslationService();
$currentLang1 = $service1->getCurrentLanguage();
echo "Current Language: " . ($currentLang1 ? $currentLang1->name . " ({$currentLang1->code})" : 'None') . "\n";

// Check what session shows initially
echo "Session locale: " . (session('locale') ?: 'null') . "\n";

// Test 3: Set session and test SAME instance
echo "\n3. Set session to 'sd' and test SAME instance:\n";
session(['locale' => 'sd']);
echo "Session locale after setting: " . (session('locale') ?: 'null') . "\n";
$currentLang2 = $service1->getCurrentLanguage();
echo "Current Language (same instance): " . ($currentLang2 ? $currentLang2->name . " ({$currentLang2->code})" : 'None') . "\n";

// Test 4: Create NEW instance after setting session
echo "\n4. Create NEW instance after setting session:\n";
$service2 = new TranslationService();
$currentLang3 = $service2->getCurrentLanguage();
echo "Current Language (new instance): " . ($currentLang3 ? $currentLang3->name . " ({$currentLang3->code})" : 'None') . "\n";

// Test 5: Set session to English and test
echo "\n5. Set session to 'en' and test:\n";
session(['locale' => 'en']);
echo "Session locale after setting to en: " . (session('locale') ?: 'null') . "\n";
$currentLang4 = $service2->getCurrentLanguage();
echo "Current Language (checking dynamic): " . ($currentLang4 ? $currentLang4->name . " ({$currentLang4->code})" : 'None') . "\n";

echo "\n=== Debug Complete ===\n";
