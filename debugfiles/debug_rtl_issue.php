<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== COMPREHENSIVE RTL DEBUG ===\n";

try {
    echo "1. Database check:\n";
    $languages = \App\Models\Language::all();
    foreach ($languages as $lang) {
        echo "   {$lang->code}: is_rtl=" . var_export($lang->is_rtl, true) . " (type: " . gettype($lang->is_rtl) . "), active=" . var_export($lang->is_active, true) . "\n";
    }

    echo "\n2. Direct method simulation:\n";

    // Simulate the exact isRtl method logic
    function testIsRtl($langCode = null) {
        echo "   testIsRtl('" . ($langCode ?: 'null') . "') called\n";

        if ($langCode) {
            echo "   Branch: explicit langCode\n";
            // For explicit language code, get fresh data
            $language = \App\Models\Language::where('code', $langCode)->where('is_active', true)->first();
            echo "   Language query result: " . ($language ? "found {$language->code}" : "not found") . "\n";

            if ($language) {
                echo "   Language is_rtl: " . var_export($language->is_rtl, true) . "\n";
                $result = (bool) $language->is_rtl;
                echo "   Boolean cast: " . ($result ? 'true' : 'false') . "\n";
                return $result;
            }
            return false;
        }

        echo "   Branch: current language\n";
        // Current language logic here...
        return false;
    }

    echo "\n3. Testing explicit language codes:\n";
    foreach (['sd', 'ur', 'ar', 'en'] as $code) {
        $result = testIsRtl($code);
        echo "   Result for {$code}: " . ($result ? 'true' : 'false') . "\n\n";
    }

    echo "4. Service method test:\n";
    $service = app(\App\Services\TranslationService::class);
    foreach (['sd', 'ur', 'ar', 'en'] as $code) {
        $result = $service->isRtl($code);
        echo "   Service isRtl('{$code}'): " . ($result ? 'true' : 'false') . "\n";
    }

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
    echo "Trace:\n" . $e->getTraceAsString() . "\n";
}
