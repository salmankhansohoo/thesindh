<?php

require_once __DIR__ . '/../vendor/autoload.php';

$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

if (! config('database.allow_destructive_commands', false)) {
    fwrite(STDERR, "Destructive database commands are disabled.\n");
    fwrite(STDERR, "Set ALLOW_DESTRUCTIVE_DB_COMMANDS=true in .env to run this debug script.\n");
    exit(1);
}

// Clear and refresh database (requires explicit ALLOW_DESTRUCTIVE_DB_COMMANDS=true)
\Illuminate\Support\Facades\Artisan::call('migrate:fresh');
\Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'RolePermissionSeeder']);

// Test direct permission assignment
$user = \App\Models\User::factory()->create();
$permission = \App\Models\Permission::where('slug', 'edit-posts')->first();

echo "=== DIRECT PERMISSION TEST ===\n";
echo "User ID: {$user->id}\n";
echo "Permission: {$permission->name} (slug: {$permission->slug}, id: {$permission->id})\n";

echo "\n--- Before assignment ---\n";
echo "hasPermission('edit-posts'): " . ($user->hasPermission('edit-posts') ? 'true' : 'false') . "\n";
echo "can('edit-posts'): " . ($user->can('edit-posts') ? 'true' : 'false') . "\n";

echo "\n--- Assigning direct permission ---\n";
$user->givePermissionTo($permission);

echo "\n--- After assignment ---\n";
echo "hasPermission('edit-posts'): " . ($user->hasPermission('edit-posts') ? 'true' : 'false') . "\n";
echo "can('edit-posts'): " . ($user->can('edit-posts') ? 'true' : 'false') . "\n";

// Check database records
$userPermissions = \App\Models\UserPermission::where('user_id', $user->id)->get();
echo "\n--- UserPermission records ---\n";
foreach ($userPermissions as $userPerm) {
    echo "UserPermission: user_id={$userPerm->user_id}, permission_id={$userPerm->permission_id}, granted={$userPerm->granted}\n";
}

echo "\n=== END TEST ===\n";
