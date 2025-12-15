<?php

require_once __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use App\Services\TranslationService;
use App\Models\Language;

// Bootstrap Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Debug Context Detection ===\n\n";

try {
    $translationService = new TranslationService();
    
    echo "1. Test path detection:\n";
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    echo "Request path: " . request()->path() . "\n";
    echo "Starts with 'admin': " . (str_starts_with(request()->path(), 'admin') ? 'true' : 'false') . "\n";
    
    // Test the isAdminContext method directly
    $reflection = new ReflectionClass($translationService);
    $method = $reflection->getMethod('isAdminContext');
    $method->setAccessible(true);
    $isAdmin = $method->invoke($translationService);
    
    echo "isAdminContext result: " . ($isAdmin ? 'true' : 'false') . "\n";
    
    echo "\n2. Test with frontend path:\n";
    $request = Request::create('/home', 'GET');
    app()->instance('request', $request);
    
    echo "Request path: " . request()->path() . "\n";
    echo "Starts with 'admin': " . (str_starts_with(request()->path(), 'admin') ? 'true' : 'false') . "\n";
    
    $isAdmin = $method->invoke($translationService);
    echo "isAdminContext result: " . ($isAdmin ? 'true' : 'false') . "\n";
    
    echo "\n3. Test switchLanguage with proper admin context:\n";
    // Set admin request
    $request = Request::create('/admin/dashboard', 'GET');
    app()->instance('request', $request);
    
    echo "Testing English switch in admin:\n";
    $result = $translationService->switchLanguage('en');
    echo "Result: " . ($result ? 'Success' : 'Failed') . "\n";
    
    echo "\n4. Test switchLanguage with frontend context:\n";
    // Set frontend request
    $request = Request::create('/home', 'GET');
    app()->instance('request', $request);
    
    echo "Testing English switch in frontend:\n";
    $result = $translationService->switchLanguage('en');
    echo "Result: " . ($result ? 'Success' : 'Failed') . "\n";
    
    echo "Testing Sindhi switch in frontend:\n";
    $result = $translationService->switchLanguage('sd');
    echo "Result: " . ($result ? 'Success' : 'Failed') . "\n";
    
} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
