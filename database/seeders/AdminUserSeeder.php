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
        if (User::query()->exists()) {
            $this->command?->info('Users already exist. Skipping AdminUserSeeder.');

            return;
        }

        if (! CmsRole::query()->where('slug', 'super-admin')->exists()) {
            $this->command?->error('Super Admin role not found. Please run RolePermissionSeeder first.');

            return;
        }

        // Create a test admin user
        $adminUser = User::create([
            'email' => 'admin@example.com',
            'name' => 'Admin User',
            'first_name' => 'Admin',
            'last_name' => 'User',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
        ]);

        // Get the Super Admin role
        $superAdminRole = CmsRole::where('name', 'Super Admin')->first();

        if ($superAdminRole) {
            $adminUser->assignRole($superAdminRole);

            $this->command?->info('Admin user created with Super Admin role:');
            $this->command?->info('Email: admin@example.com');
            $this->command?->info('Password: password');
        }
    }
}
