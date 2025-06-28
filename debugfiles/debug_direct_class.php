<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== DIRECT CLASS TEST ===\n";

// Create a test class to verify our methods work
class TestTranslationService {
    protected $currentLanguage = null;

    public function switchLanguage(string $langCode): bool {
        echo "[TEST] switchLanguage('{$langCode}') called\n";

        $language = \App\Models\Language::where('code', $langCode)
            ->where('is_active', true)
            ->first();

        if (!$language) {
            echo "[TEST] Language '{$langCode}' not found\n";
            return false;
        }

        echo "[TEST] Found language: {$language->code}, is_rtl=" . var_export($language->is_rtl, true) . "\n";
        $this->currentLanguage = $language;
        return true;
    }

    public function isRtl(?string $langCode = null): bool {
        if ($langCode) {
            $language = \App\Models\Language::where('code', $langCode)->first();
            $result = $language ? (bool) $language->is_rtl : false;
            echo "[TEST] isRtl('{$langCode}'): result=" . var_export($result, true) . "\n";
            return $result;
        }

        if (!$this->currentLanguage) {
            echo "[TEST] isRtl(): no current language\n";
            return false;
        }

        $result = (bool) $this->currentLanguage->is_rtl;
        echo "[TEST] isRtl(): current_lang={$this->currentLanguage->code}, result=" . var_export($result, true) . "\n";
        return $result;
    }

    public function getCurrentLanguage() {
        return $this->currentLanguage;
    }
}

try {
    $testService = new TestTranslationService();

    echo "\n1. Testing switch to Arabic:\n";
    $testService->switchLanguage('ar');

    echo "\n2. Testing isRtl() without parameter:\n";
    $rtl = $testService->isRtl();
    echo "Result: " . ($rtl ? 'true' : 'false') . "\n";

    echo "\n3. Testing isRtl('ur') with parameter:\n";
    $rtlUrdu = $testService->isRtl('ur');
    echo "Result: " . ($rtlUrdu ? 'true' : 'false') . "\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
