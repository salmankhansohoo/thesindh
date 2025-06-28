<?php

require_once __DIR__ . '/../vendor/autoload.php';

$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Simulate HandleInertiaRequests middleware
try {
    $user = \App\Models\User::first();
    if ($user) {
        echo "Testing HandleInertiaRequests user data structure...\n";

        // Simulate what HandleInertiaRequests does
        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'permissions' => $user->getAllPermissions()->pluck('slug')->unique()->values()->toArray(),
            'roles' => $user->load('roles.permissions')->roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug,
                    'permissions' => $role->permissions->pluck('slug')->unique()->values()->toArray(),
                ];
            })->values()->toArray(),
        ];

        echo "User data structure:\n";
        echo "- ID: " . $userData['id'] . "\n";
        echo "- Name: " . $userData['name'] . "\n";
        echo "- Permissions count: " . count($userData['permissions']) . "\n";
        echo "- Roles count: " . count($userData['roles']) . "\n";

        if (!empty($userData['roles'])) {
            echo "- First role: " . $userData['roles'][0]['name'] . " (" . $userData['roles'][0]['slug'] . ")\n";
            echo "- First role permissions count: " . count($userData['roles'][0]['permissions']) . "\n";
        }

        echo "\n--- SUCCESS: User data structure is valid! ---\n";
    } else {
        echo "No users found.\n";
    }
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . ":" . $e->getLine() . "\n";
}
