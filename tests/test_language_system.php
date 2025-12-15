<?php

require_once __DIR__ . '/vendor/autoload.php';

// Load Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Language;
use App\Models\Post;

echo "=== LANGUAGE SYSTEM TEST ===\n\n";

// Test 1: Check if languages exist
echo "1. Testing Languages:\n";
$languages = Language::all();
foreach ($languages as $language) {
    echo "   - {$language->name} ({$language->code}) [RTL: " . ($language->is_rtl ? 'Yes' : 'No') . ", Default: " . ($language->is_default ? 'Yes' : 'No') . "]\n";
}
echo "\n";

// Test 2: Check default language
echo "2. Default Language:\n";
$defaultLanguage = Language::where('is_default', true)->first();
if ($defaultLanguage) {
    echo "   - {$defaultLanguage->name} ({$defaultLanguage->code})\n\n";
} else {
    echo "   - No default language found\n\n";
}

// Test 3: Test translatable content
echo "3. Testing Translation System:\n";
$post = Post::first();
if ($post) {
    echo "   - Original Post: {$post->title}\n";

    // Check if translations exist
    $translations = $post->translations()->get();
    echo "   - Translations count: " . $translations->count() . "\n";

    foreach ($translations as $translation) {
        $language = Language::find($translation->language_id);
        $title = isset($translation->content['title']) ? $translation->content['title'] : 'No title';
        echo "     * {$language->name}: {$title}\n";
    }
} else {
    echo "   - No posts found for testing\n";
}
echo "\n";

// Test 4: Test RTL detection
echo "4. Testing RTL Support:\n";
$rtlLanguages = Language::rtl()->get();
echo "   - RTL Languages: " . $rtlLanguages->pluck('name')->implode(', ') . "\n";

$ltrLanguages = Language::ltr()->get();
echo "   - LTR Languages: " . $ltrLanguages->pluck('name')->implode(', ') . "\n\n";

// Test 5: Test display methods
echo "5. Testing Display Methods:\n";
foreach ($languages as $language) {
    echo "   - {$language->name}:\n";
    echo "     * Native Name: " . ($language->native_name ?: 'N/A') . "\n";
    echo "     * Flag: " . ($language->flag_emoji ?: 'N/A') . "\n";
    echo "     * Direction: {$language->getDirection()}\n";
}

echo "\n=== TEST COMPLETED ===\n";
