#!/usr/bin/env php
<?php

require __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Language;
use App\Services\TranslationService;

echo "=== Testing LanguageSwitcher Functionality ===\n";

// Test admin context filtering
echo "\n1. Testing Admin Context Filtering\n";
echo "-----------------------------------\n";

$adminLanguages = Language::adminActive()->get();
echo "Admin Active Languages: " . $adminLanguages->count() . "\n";
foreach ($adminLanguages as $lang) {
    echo "  - {$lang->name} ({$lang->code}) - Admin Active: " . ($lang->is_admin_active ? 'Yes' : 'No') . "\n";
}

$adminDefault = Language::adminDefault()->first();
echo "Admin Default Language: " . ($adminDefault ? $adminDefault->name : 'None') . "\n";

// Test frontend context filtering
echo "\n2. Testing Frontend Context Filtering\n";
echo "-------------------------------------\n";

$frontendLanguages = Language::frontendActive()->get();
echo "Frontend Active Languages: " . $frontendLanguages->count() . "\n";
foreach ($frontendLanguages as $lang) {
    echo "  - {$lang->name} ({$lang->code}) - Frontend Active: " . ($lang->is_frontend_active ? 'Yes' : 'No') . "\n";
}

$frontendDefault = Language::frontendDefault()->first();
echo "Frontend Default Language: " . ($frontendDefault ? $frontendDefault->name : 'None') . "\n";

// Test TranslationService methods
echo "\n3. Testing TranslationService Integration\n";
echo "----------------------------------------\n";

$service = app(TranslationService::class);

$adminLangs = $service->getAdminLanguages();
echo "Admin Languages from Service: " . $adminLangs->count() . "\n";

$frontendLangs = $service->getFrontendLanguages();
echo "Frontend Languages from Service: " . $frontendLangs->count() . "\n";

$adminDefaultFromService = $service->getAdminDefaultLanguage();
echo "Admin Default from Service: " . ($adminDefaultFromService ? $adminDefaultFromService->name : 'None') . "\n";

$frontendDefaultFromService = $service->getFrontendDefaultLanguage();
echo "Frontend Default from Service: " . ($frontendDefaultFromService ? $frontendDefaultFromService->name : 'None') . "\n";

// Test edge cases
echo "\n4. Testing Edge Cases\n";
echo "--------------------\n";

// Check if there are languages with conflicting states
$conflictingLanguages = Language::where('is_active', false)
    ->where(function($query) {
        $query->where('is_admin_active', true)
              ->orWhere('is_frontend_active', true);
    })->get();

if ($conflictingLanguages->count() > 0) {
    echo "⚠️  Warning: Found languages with conflicting states:\n";
    foreach ($conflictingLanguages as $lang) {
        echo "  - {$lang->name}: is_active=false but admin_active={$lang->is_admin_active} or frontend_active={$lang->is_frontend_active}\n";
    }
} else {
    echo "✅ No conflicting language states found\n";
}

// Check for multiple defaults
$multipleAdminDefaults = Language::where('is_admin_default', true)->count();
$multipleFrontendDefaults = Language::where('is_frontend_default', true)->count();

echo "Admin Default Languages Count: {$multipleAdminDefaults} " . ($multipleAdminDefaults === 1 ? '✅' : '⚠️') . "\n";
echo "Frontend Default Languages Count: {$multipleFrontendDefaults} " . ($multipleFrontendDefaults === 1 ? '✅' : '⚠️') . "\n";

echo "\n=== LanguageSwitcher Test Completed! ===\n";
