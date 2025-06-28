<?php

require_once __DIR__ . '/../vendor/autoload.php';

$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Test the permission system
try {
    $user = \App\Models\User::first();
    if ($user) {
        echo "Testing user: " . $user->name . "\n";
        echo "User ID: " . $user->id . "\n";

        // Test getAllPermissions - this was causing the SQL error
        echo "\n--- Testing getAllPermissions() ---\n";
        $permissions = $user->getAllPermissions();
        echo "Permissions count: " . $permissions->count() . "\n";
        echo "Permission slugs: " . $permissions->pluck('slug')->join(', ') . "\n";

        // Test roles
        echo "\n--- Testing roles ---\n";
        $roles = $user->roles;
        echo "Roles count: " . $roles->count() . "\n";
        echo "Role names: " . $roles->pluck('name')->join(', ') . "\n";

        echo "\n--- SUCCESS: No SQL errors! ---\n";
    } else {
        echo "No users found in database.\n";
    }
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . ":" . $e->getLine() . "\n";
}
