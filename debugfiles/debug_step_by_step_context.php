<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use App\Services\TranslationService;

// Bootstrap Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Step-by-step Debug isAdminContext ===\n\n";

try {
    // Set admin request
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    echo "1. Console check:\n";
    echo "app()->runningInConsole(): " . (app()->runningInConsole() ? 'true' : 'false') . "\n";
    
    echo "\n2. Request check:\n";
    echo "request() exists: " . (request() ? 'true' : 'false') . "\n";
    
    if (request()) {
        $path = request()->path();
        echo "Request path: '$path'\n";
        echo "str_starts_with(path, 'admin'): " . (str_starts_with($path, 'admin') ? 'true' : 'false') . "\n";
        
        echo "\n3. Route check:\n";
        $route = request()->route();
        echo "Route exists: " . ($route ? 'true' : 'false') . "\n";
        
        if ($route) {
            $middleware = $route->gatherMiddleware();
            echo "Middleware: " . json_encode($middleware) . "\n";
            
            $routeName = $route->getName();
            echo "Route name: " . ($routeName ?? 'null') . "\n";
        }
    }
    
    // Now test our method manually step by step
    echo "\n4. Manual implementation:\n";
    
    function testIsAdminContext(): bool 
    {
        echo "  - Running in console: " . (app()->runningInConsole() ? 'true' : 'false') . "\n";
        
        if (app()->runningInConsole()) {
            echo "  - Returning false due to console\n";
            return false;
        }
        
        if (request()) {
            $path = request()->path();
            echo "  - Path: '$path'\n";
            echo "  - Starts with admin: " . (str_starts_with($path, 'admin') ? 'true' : 'false') . "\n";
            
            if (str_starts_with($path, 'admin')) {
                echo "  - Returning true due to path\n";
                return true;
            }
            
            $route = request()->route();
            if ($route) {
                $middleware = $route->gatherMiddleware();
                if (in_array('admin', $middleware) || in_array('auth:admin', $middleware)) {
                    echo "  - Returning true due to middleware\n";
                    return true;
                }
                
                $routeName = $route->getName();
                if ($routeName && str_starts_with($routeName, 'admin.')) {
                    echo "  - Returning true due to route name\n";
                    return true;
                }
            }
        }
        
        echo "  - Returning false (default)\n";
        return false;
    }
    
    $result = testIsAdminContext();
    echo "Final result: " . ($result ? 'true' : 'false') . "\n";
    
} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
