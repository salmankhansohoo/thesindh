<?php

require_once __DIR__ . '/vendor/autoload.php';

// Fresh bootstrap
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== LOCALE DEBUGGING ===\n";

try {
    $service = app(\App\Services\TranslationService::class);

    echo "1. Initial state:\n";
    echo "   App::getLocale(): " . App::getLocale() . "\n";
    echo "   Session locale: " . (session('locale') ?? 'null') . "\n";

    echo "\n2. Switch to Arabic:\n";
    $switched = $service->switchLanguage('ar');
    echo "   Switched: " . ($switched ? 'Yes' : 'No') . "\n";
    echo "   App::getLocale(): " . App::getLocale() . "\n";
    echo "   Session locale: " . (session('locale') ?? 'null') . "\n";

    $current = $service->getCurrentLanguage();
    if ($current) {
        echo "   Current language object: {$current->code} (RTL: " . var_export($current->is_rtl, true) . ")\n";
    }

    echo "\n3. Manual database check for current locale:\n";
    $currentLangCode = App::getLocale();
    $sessionLang = session('locale');
    $checkCode = $sessionLang ?: $currentLangCode;
    echo "   Checking code: {$checkCode}\n";

    $language = \App\Models\Language::where('code', $checkCode)->where('is_active', true)->first();
    if ($language) {
        echo "   Found language: {$language->code}, RTL: " . var_export($language->is_rtl, true) . "\n";
        echo "   Boolean cast: " . ((bool) $language->is_rtl ? 'true' : 'false') . "\n";
    } else {
        echo "   No language found for code: {$checkCode}\n";
    }

    echo "\n4. Direct isRtl calls:\n";
    echo "   isRtl(): " . ($service->isRtl() ? 'true' : 'false') . "\n";
    echo "   isRtl('ar'): " . ($service->isRtl('ar') ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
