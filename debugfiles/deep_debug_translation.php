<?php

use App\Services\TranslationService;
use App\Models\Language;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\App;

echo "=== Deep Debug of TranslationService ===\n";

// Clear any existing session
session()->forget('locale');

echo "\n1. Check raw database state:\n";
$allLangs = DB::table('languages')->select('code', 'name', 'is_default', 'is_active')->get();
foreach ($allLangs as $lang) {
    echo "- {$lang->name} ({$lang->code}): default=" . ($lang->is_default ? 'true' : 'false') . ", active=" . ($lang->is_active ? 'true' : 'false') . "\n";
}

echo "\n2. Check Laravel App::getLocale():\n";
echo "App::getLocale(): " . App::getLocale() . "\n";

echo "\n3. Check session state:\n";
echo "Session locale: " . (session('locale') ?: 'null') . "\n";

echo "\n4. Test Language model query directly:\n";
$defaultFromModel = Language::where('is_default', true)->first();
echo "Default from Language model: " . ($defaultFromModel ? $defaultFromModel->name . " ({$defaultFromModel->code})" : 'None') . "\n";

echo "\n5. Test constructor step by step:\n";
echo "Creating new TranslationService...\n";
$service = new TranslationService();
echo "After construction, getCurrentLanguage(): " . ($service->getCurrentLanguage() ? $service->getCurrentLanguage()->name . " ({$service->getCurrentLanguage()->code})" : 'None') . "\n";

echo "\n6. Test setting session and calling getCurrentLanguage again:\n";
session(['locale' => 'sd']);
echo "Set session to 'sd'\n";
echo "getCurrentLanguage(): " . ($service->getCurrentLanguage() ? $service->getCurrentLanguage()->name . " ({$service->getCurrentLanguage()->code})" : 'None') . "\n";

echo "\n=== Deep Debug Complete ===\n";
