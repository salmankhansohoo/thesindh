<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\CmsRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        // Create a test admin user
        $adminUser = User::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin User',
                'first_name' => 'Admin',
                'last_name' => 'User',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ]
        );

        // Get the Super Admin role
        $superAdminRole = CmsRole::where('name', 'Super Admin')->first();

        if ($superAdminRole) {
            // Assign Super Admin role to the user
            $adminUser->assignRole($superAdminRole);

            $this->command->info('Admin user created with Super Admin role:');
            $this->command->info('Email: admin@example.com');
            $this->command->info('Password: password');
        } else {
            $this->command->error('Super Admin role not found. Please run RolePermissionSeeder first.');
        }
    }
}
