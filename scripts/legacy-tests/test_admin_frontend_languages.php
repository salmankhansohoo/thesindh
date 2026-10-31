<?php

use App\Services\TranslationService;
use App\Models\Language;

echo "=== Testing New Admin/Frontend Language System ===\n";

// Test the service
$service = new TranslationService();

echo "\n1. Check all languages in database:\n";
foreach (Language::all() as $lang) {
    echo "- {$lang->name} ({$lang->code}):\n";
    echo "  Admin: Active=" . ($lang->is_admin_active ? 'Yes' : 'No') . ", Default=" . ($lang->is_admin_default ? 'Yes' : 'No') . "\n";
    echo "  Frontend: Active=" . ($lang->is_frontend_active ? 'Yes' : 'No') . ", Default=" . ($lang->is_frontend_default ? 'Yes' : 'No') . "\n";
}

echo "\n2. Test admin languages:\n";
$adminLangs = $service->getAdminLanguages();
echo "Admin active languages: " . $adminLangs->pluck('name')->join(', ') . "\n";

echo "\n3. Test frontend languages:\n";
$frontendLangs = $service->getFrontendLanguages();
echo "Frontend active languages: " . $frontendLangs->pluck('name')->join(', ') . "\n";

echo "\n4. Test admin default:\n";
$adminDefault = $service->getAdminDefaultLanguage();
echo "Admin default: " . ($adminDefault ? $adminDefault->name . " ({$adminDefault->code})" : 'None') . "\n";

echo "\n5. Test frontend default:\n";
$frontendDefault = $service->getFrontendDefaultLanguage();
echo "Frontend default: " . ($frontendDefault ? $frontendDefault->name . " ({$frontendDefault->code})" : 'None') . "\n";

echo "\n6. Test current language (should be frontend context):\n";
$current = $service->getCurrentLanguage();
echo "Current language: " . ($current ? $current->name . " ({$current->code})" : 'None') . "\n";

echo "\n7. Test context detection:\n";
$reflection = new ReflectionClass($service);
$method = $reflection->getMethod('isAdminContext');
$method->setAccessible(true);
$isAdmin = $method->invoke($service);
echo "Is admin context: " . ($isAdmin ? 'Yes' : 'No') . "\n";

echo "\n=== Test Complete ===\n";
