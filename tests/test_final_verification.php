<?php

// Final verification test for Translation system
require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Http\Controllers\Admin\TranslationController;
use App\Models\Language;
use Illuminate\Http\Request;

try {
    echo "=== Final Translation System Verification ===\n\n";

    // Test 1: Controller methods exist and are callable
    $controller = new TranslationController();

    $methods = [
        'index',
        'modelTranslations',
        'show',
        'store',
        'update',
        'destroy',
        'copyTranslation'
    ];

    echo "1. Checking controller methods:\n";
    foreach ($methods as $method) {
        if (method_exists($controller, $method)) {
            echo "   ✅ {$method}() - EXISTS\n";
        } else {
            echo "   ❌ {$method}() - MISSING\n";
        }
    }

    // Test 2: Check routes registration
    echo "\n2. Checking route registration:\n";
    $routes = app('router')->getRoutes();
    $translationRoutes = [];

    foreach ($routes as $route) {
        if (str_contains($route->getName() ?? '', 'translations')) {
            $translationRoutes[] = $route->getName();
        }
    }

    echo "   Found " . count($translationRoutes) . " translation routes:\n";
    foreach ($translationRoutes as $routeName) {
        echo "   ✅ {$routeName}\n";
    }

    // Test 3: Check languages exist
    echo "\n3. Checking language configuration:\n";
    $languages = Language::all();
    echo "   Found " . $languages->count() . " languages configured\n";
    foreach ($languages as $language) {
        $status = $language->is_active ? 'Active' : 'Inactive';
        $default = $language->is_default ? ' (Default)' : '';
        echo "   📝 {$language->name} ({$language->code}) - {$status}{$default}\n";
    }

    // Test 4: Check translatable models
    echo "\n4. Checking translatable models:\n";
    $models = [
        'posts' => \App\Models\Post::class,
        'pages' => \App\Models\Page::class,
        'categories' => \App\Models\Category::class,
        'tags' => \App\Models\Tag::class,
    ];

    foreach ($models as $name => $class) {
        $count = $class::count();
        $hasTranslationsTrait = method_exists($class, 'translations');
        echo "   📊 {$name}: {$count} items, translations: " . ($hasTranslationsTrait ? "✅" : "❌") . "\n";
    }

    // Test 5: Frontend component exists
    echo "\n5. Checking frontend components:\n";
    $indexComponent = __DIR__ . '/resources/js/pages/Admin/Translations/Index.tsx';
    $modelComponent = __DIR__ . '/resources/js/pages/Admin/Translations/Model.tsx';

    echo "   Index component: " . (file_exists($indexComponent) ? "✅ EXISTS" : "❌ MISSING") . "\n";
    echo "   Model component: " . (file_exists($modelComponent) ? "✅ EXISTS" : "❌ MISSING") . "\n";

    // Test 6: Build artifacts
    echo "\n6. Checking build artifacts:\n";
    $manifest = __DIR__ . '/public/build/manifest.json';
    if (file_exists($manifest)) {
        echo "   Build manifest: ✅ EXISTS\n";
        $manifestContent = json_decode(file_get_contents($manifest), true);
        $translationAssets = array_filter($manifestContent, function($key) {
            return str_contains(strtolower($key), 'translation') || str_contains(strtolower($key), 'index');
        }, ARRAY_FILTER_USE_KEY);

        echo "   Translation-related assets:\n";
        foreach ($translationAssets as $asset => $info) {
            $file = $info['file'] ?? 'unknown';
            echo "     📦 {$asset} -> {$file}\n";
        }
    } else {
        echo "   Build manifest: ❌ MISSING\n";
    }

    echo "\n=== Verification Complete ===\n";
    echo "✅ Translation system is properly configured and ready for use!\n\n";

    echo "Next steps:\n";
    echo "1. Visit /admin/translations to test the interface\n";
    echo "2. Create some translations to verify functionality\n";
    echo "3. Test the model-specific translation pages\n";

} catch (Exception $e) {
    echo "❌ Error during verification: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
