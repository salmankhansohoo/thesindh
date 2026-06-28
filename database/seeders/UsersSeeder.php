<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Models\User;
use App\Models\CmsRole;
use App\Models\UserRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class UsersSeeder extends Seeder
{
    public function run(): void
    {
        if (User::query()->exists()) {
            $this->command?->info('Users already exist. Skipping UsersSeeder.');

            return;
        }

        if (! CmsRole::query()->exists()) {
            $this->command?->error('No roles found. Please run RolePermissionSeeder first.');

            return;
        }

        $this->command?->info('Creating default users for all roles...');

        $superAdmin = User::create([
            'email' => 'superadmin@example.com',
            'name' => 'Super Administrator',
            'first_name' => 'Super',
            'last_name' => 'Administrator',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
            'account_status' => AccountStatus::Approved->value,
            'approved_at' => now(),
            'created_by' => null,
        ]);

        $superAdminRole = CmsRole::where('slug', 'super-admin')->first();
        if ($superAdminRole) {
            UserRole::create([
                'user_id' => $superAdmin->id,
                'role_id' => $superAdminRole->id,
                'team_id' => null,
                'assigned_by' => $superAdmin->id,
                'expires_at' => null,
            ]);
            $this->command?->info('✓ Super Admin created: superadmin@example.com');
        }

        // Step 2: Authenticate as Super Admin for creating other users
        Auth::login($superAdmin);

        // Step 3: Create Admin User (created by Super Admin)
        $admin = User::create([
            'email' => 'admin@example.com',
            'name' => 'John Administrator',
            'first_name' => 'John',
            'last_name' => 'Administrator',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
            'account_status' => AccountStatus::Approved->value,
            'approved_at' => now(),
            'created_by' => $superAdmin->id,
        ]);

        $adminRole = CmsRole::where('slug', 'admin')->first();
        if ($adminRole) {
            $admin->assignRole($adminRole->slug);
            $this->command?->info('✓ Admin created: admin@example.com');
        }

        // Step 4: Create Editor Users (created by Super Admin)
        $editors = [
            [
                'email' => 'editor@example.com',
                'name' => 'Sarah Editor',
                'first_name' => 'Sarah',
                'last_name' => 'Editor',
            ],
            [
                'email' => 'editor2@example.com',
                'name' => 'Michael Content',
                'first_name' => 'Michael',
                'last_name' => 'Content',
            ],
        ];

        $editorRole = CmsRole::where('slug', 'editor')->first();
        foreach ($editors as $editorData) {
            $editor = User::create([
                'email' => $editorData['email'],
                'name' => $editorData['name'],
                'first_name' => $editorData['first_name'],
                'last_name' => $editorData['last_name'],
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
                'created_by' => $superAdmin->id,
            ]);

            if ($editorRole) {
                $editor->assignRole($editorRole->slug);
                $this->command?->info('✓ Editor created: '.$editorData['email']);
            }
        }

        // Step 5: Create Author Users (created by Super Admin)
        $authors = [
            [
                'email' => 'author@example.com',
                'name' => 'David Author',
                'first_name' => 'David',
                'last_name' => 'Author',
            ],
            [
                'email' => 'author2@example.com',
                'name' => 'Emma Writer',
                'first_name' => 'Emma',
                'last_name' => 'Writer',
            ],
            [
                'email' => 'author3@example.com',
                'name' => 'James Blogger',
                'first_name' => 'James',
                'last_name' => 'Blogger',
            ],
        ];

        $authorRole = CmsRole::where('slug', 'author')->first();
        foreach ($authors as $authorData) {
            $author = User::create([
                'email' => $authorData['email'],
                'name' => $authorData['name'],
                'first_name' => $authorData['first_name'],
                'last_name' => $authorData['last_name'],
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
                'created_by' => $superAdmin->id,
            ]);

            if ($authorRole) {
                $author->assignRole($authorRole->slug);
                $this->command?->info('✓ Author created: '.$authorData['email']);
            }
        }

        // Step 6: Create Contributor Users (created by Super Admin)
        $contributors = [
            [
                'email' => 'contributor@example.com',
                'name' => 'Lisa Contributor',
                'first_name' => 'Lisa',
                'last_name' => 'Contributor',
            ],
            [
                'email' => 'contributor2@example.com',
                'name' => 'Mark Helper',
                'first_name' => 'Mark',
                'last_name' => 'Helper',
            ],
        ];

        $contributorRole = CmsRole::where('slug', 'contributor')->first();
        foreach ($contributors as $contributorData) {
            $contributor = User::create([
                'email' => $contributorData['email'],
                'name' => $contributorData['name'],
                'first_name' => $contributorData['first_name'],
                'last_name' => $contributorData['last_name'],
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
                'created_by' => $superAdmin->id,
            ]);

            if ($contributorRole) {
                $contributor->assignRole($contributorRole->slug);
                $this->command?->info('✓ Contributor created: '.$contributorData['email']);
            }
        }

        // Step 7: Create Subscriber Users (created by Super Admin)
        $subscribers = [
            [
                'email' => 'subscriber@example.com',
                'name' => 'Jane Subscriber',
                'first_name' => 'Jane',
                'last_name' => 'Subscriber',
            ],
            [
                'email' => 'subscriber2@example.com',
                'name' => 'Bob User',
                'first_name' => 'Bob',
                'last_name' => 'User',
            ],
            [
                'email' => 'subscriber3@example.com',
                'name' => 'Alice Member',
                'first_name' => 'Alice',
                'last_name' => 'Member',
            ],
        ];

        $subscriberRole = CmsRole::where('slug', 'subscriber')->first();
        foreach ($subscribers as $subscriberData) {
            $subscriber = User::create([
                'email' => $subscriberData['email'],
                'name' => $subscriberData['name'],
                'first_name' => $subscriberData['first_name'],
                'last_name' => $subscriberData['last_name'],
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'account_status' => AccountStatus::Approved->value,
                'approved_at' => now(),
                'created_by' => $superAdmin->id,
            ]);

            if ($subscriberRole) {
                $subscriber->assignRole($subscriberRole->slug);
                $this->command?->info('✓ Subscriber created: '.$subscriberData['email']);
            }
        }

        Auth::logout();

        $this->command?->info('');
        $this->command?->info('Default users created with password: password');
        $this->command?->info('Total users: '.User::count());
    }
}
