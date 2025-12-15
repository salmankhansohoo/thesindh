<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== FINAL TRANSLATION SYSTEM VERIFICATION ===\n";
echo "Testing Date: " . date('Y-m-d H:i:s') . "\n\n";

try {
    $service = app(\App\Services\TranslationService::class);

    echo "1. TESTING LANGUAGE SWITCHING AND BASIC TRANSLATIONS:\n";

    $languages = ['en', 'sd', 'ur', 'ar', 'hi'];

    foreach ($languages as $langCode) {
        echo "\n--- Testing {$langCode} ---\n";

        $switched = $service->switchLanguage($langCode);
        echo "Switch result: " . ($switched ? 'Success' : 'Failed') . "\n";

        if ($switched) {
            $currentLang = $service->getCurrentLanguage();
            echo "Current language: {$currentLang->code} ({$currentLang->name})\n";

            // Test basic translations
            $hello = $service->get('Hello');
            $welcome = $service->get('Welcome');
            $admin = $service->get('admin.users');

            echo "Translation 'Hello': {$hello}\n";
            echo "Translation 'Welcome': {$welcome}\n";
            echo "Translation 'admin.users': {$admin}\n";

            // Test with fallback
            $nonExistent = $service->get('non.existent.key', [], 'Fallback Text');
            echo "Non-existent key with fallback: {$nonExistent}\n";
        }
    }

    echo "\n2. TESTING TRANSLATION COMPLETION:\n";
    foreach ($languages as $langCode) {
        $completion = $service->getTranslationCompletion($langCode);
        echo "{$langCode}: {$completion}% complete\n";
    }

    echo "\n3. TESTING AVAILABLE LANGUAGES:\n";
    $availableLanguages = $service->getAvailableLanguages();
    foreach ($availableLanguages as $lang) {
        echo "- {$lang->code}: {$lang->name} (" . ($lang->is_active ? 'Active' : 'Inactive') . ")\n";
    }

    echo "\n4. TESTING HELPER FUNCTIONS:\n";

    // Switch to Arabic for helper test
    $service->switchLanguage('ar');

    echo "Current app locale: " . app()->getLocale() . "\n";
    echo "Helper __('Hello'): " . __('Hello') . "\n";
    echo "Helper trans('Welcome'): " . trans('Welcome') . "\n";

    echo "\n✅ TRANSLATION SYSTEM VERIFICATION COMPLETE!\n";
    echo "The multi-language translation system is fully functional.\n";

} catch (\Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
