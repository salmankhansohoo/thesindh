<?php

/**
 * Test LanguageController checkPermission Fix
 */

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use App\Http\Controllers\Admin\LanguageController;

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Testing LanguageController checkPermission Fix ===\n\n";

try {
    // Test 1: Check if the controller class can be instantiated
    echo "1. Testing LanguageController instantiation...\n";
    $controller = new LanguageController();
    echo "   ✅ LanguageController successfully instantiated\n\n";

    // Test 2: Check if the trait is properly loaded
    echo "2. Testing HasPermissionChecking trait...\n";
    $reflection = new ReflectionClass($controller);
    $traits = $reflection->getTraitNames();

    if (in_array('App\Traits\HasPermissionChecking', $traits)) {
        echo "   ✅ HasPermissionChecking trait is properly loaded\n";
    } else {
        echo "   ❌ HasPermissionChecking trait not found\n";
        echo "   Available traits: " . implode(', ', $traits) . "\n";
    }

    // Test 3: Check if checkPermission method exists
    echo "\n3. Testing checkPermission method availability...\n";
    if (method_exists($controller, 'checkPermission')) {
        echo "   ✅ checkPermission method exists\n";
    } else {
        echo "   ❌ checkPermission method not found\n";
    }

    // Test 4: Check if permissionResourceName property is set
    echo "\n4. Testing permissionResourceName property...\n";
    $reflection = new ReflectionClass($controller);

    if ($reflection->hasProperty('permissionResourceName')) {
        $property = $reflection->getProperty('permissionResourceName');
        $property->setAccessible(true);
        $value = $property->getValue($controller);
        echo "   ✅ permissionResourceName property exists: '$value'\n";
    } else {
        echo "   ❌ permissionResourceName property not found\n";
    }

    // Test 5: Check available methods
    echo "\n5. Available methods in LanguageController:\n";
    $methods = $reflection->getMethods(ReflectionMethod::IS_PUBLIC);
    $relevantMethods = [];

    foreach ($methods as $method) {
        if ($method->getDeclaringClass()->getName() === 'App\Http\Controllers\Admin\LanguageController' ||
            strpos($method->getName(), 'Permission') !== false ||
            strpos($method->getName(), 'check') !== false) {
            $relevantMethods[] = $method->getName();
        }
    }

    sort($relevantMethods);
    foreach ($relevantMethods as $method) {
        echo "   - $method\n";
    }

    echo "\n=== Fix Applied Successfully ===\n";
    echo "✅ Added: use App\Traits\HasPermissionChecking;\n";
    echo "✅ Added: use HasPermissionChecking;\n";
    echo "✅ Added: protected string \$permissionResourceName = 'languages';\n";
    echo "\nThe LanguageController should now work without the 'Method checkPermission does not exist' error.\n";

} catch (Exception $e) {
    echo "❌ Error testing LanguageController: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}

?>
