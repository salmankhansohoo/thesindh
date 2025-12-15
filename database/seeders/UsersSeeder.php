<?php

namespace Database\Seeders;

use App\Models\Team;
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
        $this->command->info('Creating users for all roles...');

        // Get all roles
        $roles = CmsRole::all();

        if ($roles->isEmpty()) {
            $this->command->error('No roles found. Please run RolePermissionSeeder first.');
            return;
        }

        // Step 1: Create Super Admin User first (self-created)
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@example.com'],
            [
                'name' => 'Super Administrator',
                'first_name' => 'Super',
                'last_name' => 'Administrator',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_by' => null, // Self-created, no creator
            ]
        );

        $superAdminRole = CmsRole::where('slug', 'super-admin')->first();
        if ($superAdminRole && !$superAdmin->hasRole('super-admin')) {
            // Manually create role assignment for super admin (self-assigned)
            UserRole::firstOrCreate([
                'user_id' => $superAdmin->id,
                'role_id' => $superAdminRole->id,
                'team_id' => null,
            ], [
                'assigned_by' => $superAdmin->id, // Self-assigned
                'expires_at' => null,
            ]);
            $this->command->info('✓ Super Admin created: superadmin@example.com');
        }

        // Step 2: Authenticate as Super Admin for creating other users
        Auth::login($superAdmin);

        // Step 3: Create Admin User (created by Super Admin)
        $admin = User::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'John Administrator',
                'first_name' => 'John',
                'last_name' => 'Administrator',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_by' => $superAdmin->id, // Created by Super Admin
            ]
        );

        $adminRole = CmsRole::where('slug', 'admin')->first();
        if ($adminRole && !$admin->hasRole('admin')) {
            $admin->assignRole($adminRole->slug);
            $this->command->info('✓ Admin created: admin@example.com');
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
            $editor = User::firstOrCreate(
                ['email' => $editorData['email']],
                [
                    'name' => $editorData['name'],
                    'first_name' => $editorData['first_name'],
                    'last_name' => $editorData['last_name'],
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'created_by' => $superAdmin->id, // Created by Super Admin
                ]
            );

            if ($editorRole && !$editor->hasRole('editor')) {
                $editor->assignRole($editorRole->slug);
                $this->command->info('✓ Editor created: ' . $editorData['email']);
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
            $author = User::firstOrCreate(
                ['email' => $authorData['email']],
                [
                    'name' => $authorData['name'],
                    'first_name' => $authorData['first_name'],
                    'last_name' => $authorData['last_name'],
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'created_by' => $superAdmin->id, // Created by Super Admin
                ]
            );

            if ($authorRole && !$author->hasRole('author')) {
                $author->assignRole($authorRole->slug);
                $this->command->info('✓ Author created: ' . $authorData['email']);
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
            $contributor = User::firstOrCreate(
                ['email' => $contributorData['email']],
                [
                    'name' => $contributorData['name'],
                    'first_name' => $contributorData['first_name'],
                    'last_name' => $contributorData['last_name'],
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'created_by' => $superAdmin->id, // Created by Super Admin
                ]
            );

            if ($contributorRole && !$contributor->hasRole('contributor')) {
                $contributor->assignRole($contributorRole->slug);
                $this->command->info('✓ Contributor created: ' . $contributorData['email']);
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
            $subscriber = User::firstOrCreate(
                ['email' => $subscriberData['email']],
                [
                    'name' => $subscriberData['name'],
                    'first_name' => $subscriberData['first_name'],
                    'last_name' => $subscriberData['last_name'],
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'created_by' => $superAdmin->id, // Created by Super Admin
                ]
            );

            if ($subscriberRole && !$subscriber->hasRole('subscriber')) {
                $subscriber->assignRole($subscriberRole->slug);
                $this->command->info('✓ Subscriber created: ' . $subscriberData['email']);
            }
        }

        // Step 8: Logout after seeding
        Auth::logout();

        $this->command->info('');
        $this->command->info('All users created with password: password');
        $this->command->info('Total users created: ' . User::count());
        $this->command->info('Tracking: All users (except Super Admin) created by Super Admin');
        $this->command->info('Tracking: All roles assigned by Super Admin (self-assigned for Super Admin)');
    }
}
