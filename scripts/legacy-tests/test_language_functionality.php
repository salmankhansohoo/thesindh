<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Testing\Concerns\InteractsWithExceptionHandling;
use Tests\TestCase;

/**
 * Test script to verify language functionality
 */

echo "=== Language Functionality Test ===\n";

// Test 1: Check if LanguageController has toggleStatus method
echo "\n1. Testing LanguageController::toggleStatus method exists...\n";

try {
    $controller = new App\Http\Controllers\Admin\LanguageController();

    if (method_exists($controller, 'toggleStatus')) {
        echo "✅ LanguageController::toggleStatus method exists\n";
    } else {
        echo "❌ LanguageController::toggleStatus method NOT found\n";
    }
} catch (Exception $e) {
    echo "❌ Error testing controller: " . $e->getMessage() . "\n";
}

// Test 2: Check LanguageMiddleware response handling
echo "\n2. Testing LanguageMiddleware JSON response...\n";

try {
    $middleware = new App\Http\Middleware\LanguageMiddleware(new App\Services\TranslationService());
    echo "✅ LanguageMiddleware instantiated successfully\n";
} catch (Exception $e) {
    echo "❌ Error instantiating LanguageMiddleware: " . $e->getMessage() . "\n";
}

// Test 3: Check if language routes are defined
echo "\n3. Testing route definitions...\n";

try {
    $app = require_once __DIR__ . '/bootstrap/app.php';
    $app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

    $router = app('router');
    $routes = $router->getRoutes();

    $languageRoutes = [];
    foreach ($routes as $route) {
        if (strpos($route->getName() ?? '', 'language') !== false) {
            $languageRoutes[] = $route->getName();
        }
    }

    if (in_array('admin.languages.toggleStatus', $languageRoutes)) {
        echo "✅ admin.languages.toggleStatus route is defined\n";
    } else {
        echo "❌ admin.languages.toggleStatus route NOT found\n";
        echo "Available language routes: " . implode(', ', $languageRoutes) . "\n";
    }
} catch (Exception $e) {
    echo "❌ Error checking routes: " . $e->getMessage() . "\n";
}

echo "\n=== Test Complete ===\n";
