<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== STEP BY STEP RTL DEBUG ===\n";

try {
    echo "1. Database check - RTL languages:\n";
    $languages = \App\Models\Language::select('code', 'name', 'is_rtl')->get();
    foreach ($languages as $lang) {
        echo "   {$lang->code}: {$lang->name} = " . ($lang->is_rtl ? 'RTL' : 'LTR') . " (raw: " . var_export($lang->is_rtl, true) . ")\n";
    }

    echo "\n2. Getting service instance:\n";
    $service = app(\App\Services\TranslationService::class);
    echo "   Service class: " . get_class($service) . "\n";

    echo "\n3. Testing English (should be LTR):\n";
    $service->switchLanguage('en');
    $current = $service->getCurrentLanguage();
    echo "   Current language: {$current->code}\n";
    echo "   Current language is_rtl: " . var_export($current->is_rtl, true) . "\n";
    echo "   Service isRtl(): " . ($service->isRtl() ? 'true' : 'false') . "\n";
    echo "   Service direction: " . $service->getDirection() . "\n";

    echo "\n4. Testing Arabic (should be RTL):\n";
    $service->switchLanguage('ar');
    $current = $service->getCurrentLanguage();
    echo "   Current language: {$current->code}\n";
    echo "   Current language is_rtl: " . var_export($current->is_rtl, true) . "\n";
    echo "   Service isRtl(): " . ($service->isRtl() ? 'true' : 'false') . "\n";
    echo "   Service direction: " . $service->getDirection() . "\n";

    echo "\n5. Manual method call with explicit parameter:\n";
    $explicitArabic = $service->isRtl('ar');
    echo "   isRtl('ar'): " . ($explicitArabic ? 'true' : 'false') . "\n";

    $explicitUrdu = $service->isRtl('ur');
    echo "   isRtl('ur'): " . ($explicitUrdu ? 'true' : 'false') . "\n";

    echo "\n6. Helper function test:\n";
    echo "   is_rtl_language('ar'): " . (is_rtl_language('ar') ? 'true' : 'false') . "\n";
    echo "   is_rtl_language('ur'): " . (is_rtl_language('ur') ? 'true' : 'false') . "\n";
    echo "   is_rtl_language('en'): " . (is_rtl_language('en') ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
