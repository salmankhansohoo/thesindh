<?php

use App\Models\Language;
use Illuminate\Support\Facades\App;

echo "=== Simulating loadCurrentLanguage() with debug ===\n";

$langCode = null;

echo "Step 1: Check request\n";
if (app()->runningInConsole() === false && request()) {
    $langCode = request()->get('lang');
}
echo "langCode from request: " . ($langCode ?: 'null') . "\n";

echo "Step 2: Check session\n";
if (!$langCode && function_exists('session')) {
    try {
        $langCode = session('locale');
    } catch (\Exception $e) {
        echo "Session exception: " . $e->getMessage() . "\n";
    }
}
echo "langCode from session: " . ($langCode ?: 'null') . "\n";

echo "Step 3: Process langCode\n";
$currentLanguage = null;
if ($langCode) {
    echo "Looking for language with code: $langCode\n";
    $currentLanguage = Language::where('code', $langCode)->where('is_active', true)->first();
    echo "Found language: " . ($currentLanguage ? $currentLanguage->name : 'None') . "\n";
}

echo "Step 4: Fallback to default\n";
if (!$currentLanguage) {
    echo "No current language, getting default...\n";
    $currentLanguage = Language::where('is_default', true)->first();
    echo "Default language: " . ($currentLanguage ? $currentLanguage->name . " ({$currentLanguage->code})" : 'None') . "\n";
}

echo "Step 5: Set App locale\n";
if ($currentLanguage) {
    echo "Setting App::setLocale to: " . $currentLanguage->code . "\n";
    App::setLocale($currentLanguage->code);
    echo "App::getLocale() now returns: " . App::getLocale() . "\n";
}

echo "Final result: " . ($currentLanguage ? $currentLanguage->name . " ({$currentLanguage->code})" : 'None') . "\n";

echo "\n=== Simulation Complete ===\n";
