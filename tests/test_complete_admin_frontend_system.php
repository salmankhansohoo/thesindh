<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use App\Services\TranslationService;
use App\Models\Language;

// Bootstrap Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Testing Complete Admin/Frontend Language System ===\n\n";

try {
    echo "1. Testing Language Model Scopes\n";
    echo "-------------------------------\n";
    
    // Test admin languages
    $adminLanguages = Language::adminActive()->get();
    echo "Admin Active Languages: " . $adminLanguages->count() . "\n";
    foreach ($adminLanguages as $lang) {
        echo "  - {$lang->name} ({$lang->code}) - Admin Active: " . ($lang->is_admin_active ? 'Yes' : 'No') . "\n";
    }
    
    // Test frontend languages  
    $frontendLanguages = Language::frontendActive()->get();
    echo "\nFrontend Active Languages: " . $frontendLanguages->count() . "\n";
    foreach ($frontendLanguages as $lang) {
        echo "  - {$lang->name} ({$lang->code}) - Frontend Active: " . ($lang->is_frontend_active ? 'Yes' : 'No') . "\n";
    }
    
    // Test default languages
    $adminDefault = Language::adminDefault()->first();
    $frontendDefault = Language::frontendDefault()->first();
    
    echo "\nAdmin Default: " . ($adminDefault ? $adminDefault->name . " ({$adminDefault->code})" : 'None') . "\n";
    echo "Frontend Default: " . ($frontendDefault ? $frontendDefault->name . " ({$frontendDefault->code})" : 'None') . "\n";

    echo "\n2. Testing TranslationService Methods\n";
    echo "------------------------------------\n";
    
    $translationService = new TranslationService();
    
    // Test service methods
    echo "Testing getAdminLanguages(): ";
    $adminLangs = $translationService->getAdminLanguages();
    echo $adminLangs->count() . " languages\n";
    
    echo "Testing getFrontendLanguages(): ";
    $frontendLangs = $translationService->getFrontendLanguages();
    echo $frontendLangs->count() . " languages\n";
    
    echo "Testing getAdminDefaultLanguage(): ";
    $adminDef = $translationService->getAdminDefaultLanguage();
    echo ($adminDef ? $adminDef->name : 'None') . "\n";
    
    echo "Testing getFrontendDefaultLanguage(): ";
    $frontendDef = $translationService->getFrontendDefaultLanguage();
    echo ($frontendDef ? $frontendDef->name : 'None') . "\n";
    
    echo "\n3. Testing Context Detection\n";
    echo "---------------------------\n";
    
    // Simulate admin request
    echo "Simulating admin request...\n";
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    $currentLang = $translationService->getCurrentLanguage();
    echo "Current language for admin context: " . ($currentLang ? $currentLang->name . " ({$currentLang->code})" : 'None') . "\n";
    
    // Simulate frontend request
    echo "\nSimulating frontend request...\n";
    $request = Request::create('/home', 'GET');
    app()->instance('request', $request);
    
    $currentLang = $translationService->getCurrentLanguage();
    echo "Current language for frontend context: " . ($currentLang ? $currentLang->name . " ({$currentLang->code})" : 'None') . "\n";
    
    echo "\n4. Testing Language Switching\n";
    echo "-----------------------------\n";
    
    // Test admin language switching
    echo "Testing admin language switching...\n";
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    // Try switching to English (should work for admin)
    $result = $translationService->switchLanguage('en');
    echo "Switch to English in admin context: " . ($result ? 'Success' : 'Failed') . "\n";
    
    // Try switching to Sindhi (should work for admin since it's active for admin)
    $result = $translationService->switchLanguage('sd');
    echo "Switch to Sindhi in admin context: " . ($result ? 'Success' : 'Failed') . "\n";
    
    // Test frontend language switching
    echo "\nTesting frontend language switching...\n";
    $request = Request::create('/home', 'GET');
    app()->instance('request', $request);
    
    // Try switching to English (should fail for frontend since it's not frontend active)
    $result = $translationService->switchLanguage('en');
    echo "Switch to English in frontend context: " . ($result ? 'Success' : 'Failed') . "\n";
    
    // Try switching to Sindhi (should work for frontend)
    $result = $translationService->switchLanguage('sd');
    echo "Switch to Sindhi in frontend context: " . ($result ? 'Success' : 'Failed') . "\n";
    
    echo "\n5. Testing RTL Functionality\n";
    echo "----------------------------\n";
    
    $isRtlSindhi = $translationService->isRtl('sd');
    $isRtlEnglish = $translationService->isRtl('en');
    
    echo "Sindhi RTL: " . ($isRtlSindhi ? 'Yes' : 'No') . "\n";
    echo "English RTL: " . ($isRtlEnglish ? 'Yes' : 'No') . "\n";
    
    echo "\n6. Database Verification\n";
    echo "-----------------------\n";
    
    $languages = Language::all();
    echo "All languages in database:\n";
    foreach ($languages as $lang) {
        echo "  {$lang->name} ({$lang->code}):\n";
        echo "    - Admin Active: " . ($lang->is_admin_active ? 'Yes' : 'No') . "\n";
        echo "    - Frontend Active: " . ($lang->is_frontend_active ? 'Yes' : 'No') . "\n";
        echo "    - Admin Default: " . ($lang->is_admin_default ? 'Yes' : 'No') . "\n";
        echo "    - Frontend Default: " . ($lang->is_frontend_default ? 'Yes' : 'No') . "\n";
        echo "    - RTL: " . ($lang->is_rtl ? 'Yes' : 'No') . "\n\n";
    }
    
    echo "=== Test Completed Successfully! ===\n";
    
} catch (\Exception $e) {
    echo "Error during testing: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
