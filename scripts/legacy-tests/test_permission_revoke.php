<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';
$app->boot();

use App\Models\User;
use App\Models\Permission;
use App\Models\UserPermission;

// Get first user
$user = User::first();
if (!$user) {
    echo "No users found\n";
    exit;
}

echo "Testing with User: {$user->name} (ID: {$user->id})\n";

// Get first permission
$permission = Permission::first();
if (!$permission) {
    echo "No permissions found\n";
    exit;
}

echo "Using Permission: {$permission->name} (ID: {$permission->id})\n";

// Grant permission first
$user->givePermissionTo($permission);
echo "Permission granted\n";

// Get the user permission record
$userPermission = $user->userPermissions()->where('permission_id', $permission->id)->first();
if (!$userPermission) {
    echo "Failed to find user permission record\n";
    exit;
}

echo "UserPermission ID: {$userPermission->id}\n";

// Test the revoke
try {
    $userPermission->delete();
    echo "Permission revoked successfully\n";
} catch (Exception $e) {
    echo "Error revoking permission: " . $e->getMessage() . "\n";
}

// Verify it's gone
$stillExists = $user->userPermissions()->where('permission_id', $permission->id)->exists();
echo "Permission still exists: " . ($stillExists ? 'Yes' : 'No') . "\n";
