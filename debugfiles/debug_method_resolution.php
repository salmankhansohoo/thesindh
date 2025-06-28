<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Testing Method Resolution ===\n\n";

try {
    $translationService = new \App\Services\TranslationService();
    
    echo "TranslationService instantiated successfully\n";
    
    $methods = get_class_methods($translationService);
    echo "Available methods:\n";
    foreach ($methods as $method) {
        if (str_contains($method, 'Admin') || str_contains($method, 'Frontend')) {
            echo "  - $method\n";
        }
    }
    
    echo "\nTesting method existence:\n";
    echo "hasMethod getAdminLanguages: " . (method_exists($translationService, 'getAdminLanguages') ? 'Yes' : 'No') . "\n";
    echo "hasMethod getFrontendLanguages: " . (method_exists($translationService, 'getFrontendLanguages') ? 'Yes' : 'No') . "\n";
    
    // Try reflection
    $reflection = new ReflectionClass($translationService);
    $methods = $reflection->getMethods();
    
    echo "\nMethods via reflection:\n";
    foreach ($methods as $method) {
        $name = $method->getName();
        if (str_contains($name, 'Admin') || str_contains($name, 'Frontend')) {
            echo "  - $name\n";
        }
    }
    
} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
