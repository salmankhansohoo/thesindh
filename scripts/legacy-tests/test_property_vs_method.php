<?php

use App\Services\TranslationService;
use Illuminate\Support\Facades\App;

echo "=== Testing Property vs Method ===\n";

// Clear session first
session()->forget('locale');

echo "\n1. Create fresh TranslationService:\n";
$service = new TranslationService();

echo "2. Check internal property via reflection:\n";
$reflection = new ReflectionClass($service);
$property = $reflection->getProperty('currentLanguage');
$property->setAccessible(true);
$currentLangProperty = $property->getValue($service);
echo "Internal currentLanguage property: " . ($currentLangProperty ? $currentLangProperty->name . " ({$currentLangProperty->code})" : 'null') . "\n";

echo "3. Check getCurrentLanguage() method:\n";
$currentLangMethod = $service->getCurrentLanguage();
echo "getCurrentLanguage() method: " . ($currentLangMethod ? $currentLangMethod->name . " ({$currentLangMethod->code})" : 'null') . "\n";

echo "4. Check App::getLocale():\n";
echo "App::getLocale(): " . App::getLocale() . "\n";

echo "5. Check if they are the same object:\n";
echo "Same object? " . (($currentLangProperty === $currentLangMethod) ? 'Yes' : 'No') . "\n";

echo "\n=== Property vs Method Test Complete ===\n";
