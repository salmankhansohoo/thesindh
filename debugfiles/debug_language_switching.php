<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use App\Services\TranslationService;
use App\Models\Language;

// Bootstrap Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Debug Language Switching Issue ===\n\n";

try {
    $translationService = new TranslationService();
    
    echo "1. Check English language in database:\n";
    $englishLang = Language::where('code', 'en')->first();
    if ($englishLang) {
        echo "English found in database:\n";
        echo "  - is_active: " . ($englishLang->is_active ? 'true' : 'false') . "\n";
        echo "  - is_admin_active: " . ($englishLang->is_admin_active ? 'true' : 'false') . "\n";
        echo "  - is_frontend_active: " . ($englishLang->is_frontend_active ? 'true' : 'false') . "\n";
    } else {
        echo "English language not found in database!\n";
    }
    
    echo "\n2. Test admin context detection:\n";
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    $reflection = new ReflectionClass($translationService);
    $method = $reflection->getMethod('isAdminContext');
    $method->setAccessible(true);
    $isAdmin = $method->invoke($translationService);
    
    echo "Is admin context: " . ($isAdmin ? 'true' : 'false') . "\n";
    
    echo "\n3. Test language query for English in admin context:\n";
    $query = Language::where('code', 'en')->where('is_active', true);
    if ($isAdmin) {
        $query->where('is_admin_active', true);
    }
    
    $language = $query->first();
    echo "Query result: " . ($language ? "Found - {$language->name}" : "Not found") . "\n";
    
    if (!$language) {
        echo "Query that failed:\n";
        echo "SELECT * FROM languages WHERE code = 'en' AND is_active = 1 AND is_admin_active = 1\n";
        
        // Let's see what the actual query returns
        $allEnglish = Language::where('code', 'en')->get();
        echo "All English records:\n";
        foreach ($allEnglish as $lang) {
            echo "  ID: {$lang->id}, is_active: {$lang->is_active}, is_admin_active: {$lang->is_admin_active}\n";
        }
    }
    
    echo "\n4. Test switching logic step by step:\n";
    $result = $translationService->switchLanguage('en');
    echo "Switch result: " . ($result ? 'Success' : 'Failed') . "\n";
    
    echo "\n5. Check current session locale:\n";
    if (function_exists('session')) {
        try {
            $sessionLocale = session('locale');
            echo "Session locale: " . ($sessionLocale ?? 'null') . "\n";
        } catch (\Exception $e) {
            echo "Session error: " . $e->getMessage() . "\n";
        }
    }
    
} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
