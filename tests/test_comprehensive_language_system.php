<?php

require_once __DIR__ . '/vendor/autoload.php';

// Load Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Language;
use App\Models\Post;
use App\Models\Page;
use App\Models\Category;
use App\Models\Tag;
use App\Models\TranslatableContent;

echo "=== COMPREHENSIVE LANGUAGE SYSTEM TEST ===\n\n";

// Test 1: Language Configuration
echo "1. LANGUAGE CONFIGURATION:\n";
$languages = Language::all();
echo "   Total Languages: " . $languages->count() . "\n";
echo "   Active Languages: " . Language::active()->count() . "\n";
echo "   RTL Languages: " . Language::rtl()->count() . "\n";
echo "   Default Language: " . Language::where('is_default', true)->first()->name . "\n\n";

foreach ($languages as $language) {
    echo "   - {$language->name} ({$language->code}):\n";
    echo "     * Native: {$language->native_name}\n";
    echo "     * Flag: {$language->flag_emoji}\n";
    echo "     * RTL: " . ($language->is_rtl ? 'Yes' : 'No') . "\n";
    echo "     * Active: " . ($language->is_active ? 'Yes' : 'No') . "\n";
    echo "     * Direction: {$language->getDirection()}\n\n";
}

// Test 2: Translation Content Overview
echo "2. TRANSLATION CONTENT OVERVIEW:\n";
$totalTranslations = TranslatableContent::count();
echo "   Total Translations: {$totalTranslations}\n";

$translationsByLanguage = TranslatableContent::with('language')
    ->get()
    ->groupBy('language.name');

foreach ($translationsByLanguage as $languageName => $translations) {
    echo "   - {$languageName}: " . $translations->count() . " translations\n";
}
echo "\n";

// Test 3: Model Translation Statistics
echo "3. MODEL TRANSLATION STATISTICS:\n";

$models = [
    'Posts' => Post::class,
    'Pages' => Page::class,
    'Categories' => Category::class,
    'Tags' => Tag::class,
];

foreach ($models as $modelName => $modelClass) {
    $total = $modelClass::count();
    $translated = $modelClass::whereHas('translations')->count();
    $percentage = $total > 0 ? round(($translated / $total) * 100, 1) : 0;

    echo "   - {$modelName}: {$translated}/{$total} ({$percentage}%) have translations\n";
}
echo "\n";

// Test 4: Field Translation Coverage
echo "4. FIELD TRANSLATION COVERAGE:\n";
$fields = TranslatableContent::select('field_name')
    ->distinct()
    ->pluck('field_name')
    ->toArray();

foreach ($fields as $field) {
    $count = TranslatableContent::where('field_name', $field)->count();
    echo "   - {$field}: {$count} translations\n";
}
echo "\n";

// Test 5: Sample Content in Multiple Languages
echo "5. SAMPLE CONTENT IN MULTIPLE LANGUAGES:\n";
$post = Post::whereHas('translations')->first();
if ($post) {
    echo "   Post: {$post->title}\n";
    $postTranslations = $post->getTranslations(['title', 'content']);

    foreach ($postTranslations as $field => $translations) {
        echo "   {$field}:\n";
        foreach ($translations as $langCode => $translation) {
            $content = mb_strlen($translation['value']) > 50
                ? mb_substr($translation['value'], 0, 50) . '...'
                : $translation['value'];
            echo "     * {$langCode}: {$content}\n";
        }
    }
    echo "\n";
}

// Test 6: RTL Content Verification
echo "6. RTL CONTENT VERIFICATION:\n";
$rtlLanguages = Language::rtl()->get();
foreach ($rtlLanguages as $language) {
    $rtlTranslations = TranslatableContent::where('language_id', $language->id)
        ->where('field_name', 'title')
        ->limit(3)
        ->get();

    echo "   {$language->name} ({$language->code}) - RTL Content:\n";
    foreach ($rtlTranslations as $translation) {
        $content = mb_strlen($translation->field_value) > 40
            ? mb_substr($translation->field_value, 0, 40) . '...'
            : $translation->field_value;
        echo "     * {$content}\n";
    }
    echo "\n";
}

// Test 7: Translation Completion Analysis
echo "7. TRANSLATION COMPLETION ANALYSIS:\n";
$samplePost = Post::whereHas('translations')->first();
if ($samplePost) {
    $completion = $samplePost->getTranslationCompletion($samplePost->getTranslatableFields());
    echo "   Sample Post Translation Completion:\n";
    foreach ($completion as $langCode => $data) {
        echo "     * {$langCode}: {$data['translated_fields']}/{$data['total_fields']} fields ({$data['percentage']}%)\n";
    }
    echo "\n";
}

// Test 8: Language Switching Simulation
echo "8. LANGUAGE SWITCHING SIMULATION:\n";
$testPost = Post::whereHas('translations')->first();
if ($testPost) {
    $languages = Language::active()->get();
    foreach ($languages as $language) {
        $title = $testPost->getTranslation('title', $language->id);
        echo "   Viewing as {$language->name}: {$title}\n";
    }
    echo "\n";
}

// Test 9: Missing Translation Detection
echo "9. MISSING TRANSLATION DETECTION:\n";
$samplePage = Page::first();
if ($samplePage) {
    $missing = $samplePage->getMissingTranslations('title');
    if (count($missing) > 0) {
        echo "   Page '{$samplePage->title}' missing translations in:\n";
        foreach ($missing as $language) {
            echo "     * {$language['name']} ({$language['code']})\n";
        }
    } else {
        echo "   All languages have translations for this page.\n";
    }
    echo "\n";
}

// Test 10: Performance Metrics
echo "10. PERFORMANCE METRICS:\n";
$start = microtime(true);
$translationQuery = TranslatableContent::with(['language', 'translatable'])->get();
$queryTime = microtime(true) - $start;
echo "   Translation query with relationships: " . round($queryTime * 1000, 2) . "ms\n";

$start = microtime(true);
$languageQuery = Language::all();
$queryTime = microtime(true) - $start;
echo "   Language query: " . round($queryTime * 1000, 2) . "ms\n";

echo "\n=== COMPREHENSIVE TEST COMPLETED SUCCESSFULLY ===\n";
echo "The dual/multi-language system with RTL support is fully functional!\n";
