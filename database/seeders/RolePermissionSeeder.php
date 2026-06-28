<?php

namespace Database\Seeders;

use App\Models\CmsRole;
use App\Models\Permission;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (CmsRole::query()->exists()) {
            $this->command?->info('Roles already exist. Skipping RolePermissionSeeder.');

            return;
        }

        // Create permissions first
        $permissions = [
            // User Management
            ['name' => 'View Users', 'slug' => 'view-users', 'group' => 'User Management', 'description' => 'View user listings and profiles'],
            ['name' => 'Create Users', 'slug' => 'create-users', 'group' => 'User Management', 'description' => 'Create new users'],
            ['name' => 'Edit Users', 'slug' => 'edit-users', 'group' => 'User Management', 'description' => 'Edit user information'],
            ['name' => 'Delete Users', 'slug' => 'delete-users', 'group' => 'User Management', 'description' => 'Delete users'],
            ['name' => 'Manage Users', 'slug' => 'manage-users', 'group' => 'User Management', 'description' => 'Full user management access'],

            // Role Management
            ['name' => 'View Roles', 'slug' => 'view-roles', 'group' => 'Role Management', 'description' => 'View roles and their permissions'],
            ['name' => 'Create Roles', 'slug' => 'create-roles', 'group' => 'Role Management', 'description' => 'Create new roles'],
            ['name' => 'Edit Roles', 'slug' => 'edit-roles', 'group' => 'Role Management', 'description' => 'Edit roles and their permissions'],
            ['name' => 'Delete Roles', 'slug' => 'delete-roles', 'group' => 'Role Management', 'description' => 'Delete roles'],
            ['name' => 'Manage Roles', 'slug' => 'manage-roles', 'group' => 'Role Management', 'description' => 'Full role management access'],

            // Permission Management
            ['name' => 'View Permissions', 'slug' => 'view-permissions', 'group' => 'Permission Management', 'description' => 'View permissions'],
            ['name' => 'Create Permissions', 'slug' => 'create-permissions', 'group' => 'Permission Management', 'description' => 'Create new permissions'],
            ['name' => 'Edit Permissions', 'slug' => 'edit-permissions', 'group' => 'Permission Management', 'description' => 'Edit permissions'],
            ['name' => 'Delete Permissions', 'slug' => 'delete-permissions', 'group' => 'Permission Management', 'description' => 'Delete permissions'],
            ['name' => 'Manage Permissions', 'slug' => 'manage-permissions', 'group' => 'Permission Management', 'description' => 'Full permission management access'],

            // Team Management
            ['name' => 'View Teams', 'slug' => 'view-teams', 'group' => 'Team Management', 'description' => 'View teams'],
            ['name' => 'Create Teams', 'slug' => 'create-teams', 'group' => 'Team Management', 'description' => 'Create new teams'],
            ['name' => 'Edit Teams', 'slug' => 'edit-teams', 'group' => 'Team Management', 'description' => 'Edit teams'],
            ['name' => 'Delete Teams', 'slug' => 'delete-teams', 'group' => 'Team Management', 'description' => 'Delete teams'],
            ['name' => 'Manage Teams', 'slug' => 'manage-teams', 'group' => 'Team Management', 'description' => 'Full team management access'],

            // Content Management
            ['name' => 'View Posts', 'slug' => 'view-posts', 'group' => 'Content Management', 'description' => 'View posts'],
            ['name' => 'Create Posts', 'slug' => 'create-posts', 'group' => 'Content Management', 'description' => 'Create new posts'],
            ['name' => 'Edit Posts', 'slug' => 'edit-posts', 'group' => 'Content Management', 'description' => 'Edit posts'],
            ['name' => 'Delete Posts', 'slug' => 'delete-posts', 'group' => 'Content Management', 'description' => 'Delete posts'],
            ['name' => 'Publish Posts', 'slug' => 'publish-posts', 'group' => 'Content Management', 'description' => 'Publish posts'],

            ['name' => 'View Pages', 'slug' => 'view-pages', 'group' => 'Content Management', 'description' => 'View pages'],
            ['name' => 'Create Pages', 'slug' => 'create-pages', 'group' => 'Content Management', 'description' => 'Create new pages'],
            ['name' => 'Edit Pages', 'slug' => 'edit-pages', 'group' => 'Content Management', 'description' => 'Edit pages'],
            ['name' => 'Delete Pages', 'slug' => 'delete-pages', 'group' => 'Content Management', 'description' => 'Delete pages'],
            ['name' => 'Publish Pages', 'slug' => 'publish-pages', 'group' => 'Content Management', 'description' => 'Publish pages'],

            // Categories
            ['name' => 'View Categories', 'slug' => 'view-categories', 'group' => 'Content Management', 'description' => 'View categories'],
            ['name' => 'Create Categories', 'slug' => 'create-categories', 'group' => 'Content Management', 'description' => 'Create new categories'],
            ['name' => 'Edit Categories', 'slug' => 'edit-categories', 'group' => 'Content Management', 'description' => 'Edit categories'],
            ['name' => 'Delete Categories', 'slug' => 'delete-categories', 'group' => 'Content Management', 'description' => 'Delete categories'],

            // Tags
            ['name' => 'View Tags', 'slug' => 'view-tags', 'group' => 'Content Management', 'description' => 'View tags'],
            ['name' => 'Create Tags', 'slug' => 'create-tags', 'group' => 'Content Management', 'description' => 'Create new tags'],
            ['name' => 'Edit Tags', 'slug' => 'edit-tags', 'group' => 'Content Management', 'description' => 'Edit tags'],
            ['name' => 'Delete Tags', 'slug' => 'delete-tags', 'group' => 'Content Management', 'description' => 'Delete tags'],

            // Media Management
            ['name' => 'View Media', 'slug' => 'view-media', 'group' => 'Media Management', 'description' => 'View media files'],
            ['name' => 'Upload Media', 'slug' => 'upload-media', 'group' => 'Media Management', 'description' => 'Upload media files and create/manage media folders'], // Updated description
            ['name' => 'Edit Media', 'slug' => 'edit-media', 'group' => 'Media Management', 'description' => 'Edit media file details and manage media folders'], // Updated description
            ['name' => 'Delete Media', 'slug' => 'delete-media', 'group' => 'Media Management', 'description' => 'Delete media files and media folders'], // Updated description

            // Font Management
            ['name' => 'View Fonts', 'slug' => 'view-fonts', 'group' => 'Font Management', 'description' => 'View fonts and font settings'],
            ['name' => 'Upload Fonts', 'slug' => 'upload-fonts', 'group' => 'Font Management', 'description' => 'Upload new font files'],
            ['name' => 'Edit Fonts', 'slug' => 'edit-fonts', 'group' => 'Font Management', 'description' => 'Edit font settings and properties'],
            ['name' => 'Delete Fonts', 'slug' => 'delete-fonts', 'group' => 'Font Management', 'description' => 'Delete fonts'],

            // Language Management
            ['name' => 'View Languages', 'slug' => 'view-languages', 'group' => 'Language Management', 'description' => 'View languages and language settings'],
            ['name' => 'Manage Languages', 'slug' => 'manage-languages', 'group' => 'Language Management', 'description' => 'Create, edit, and configure languages'],
            ['name' => 'Delete Languages', 'slug' => 'delete-languages', 'group' => 'Language Management', 'description' => 'Delete languages'],

            // Translation Management
            ['name' => 'View Translations', 'slug' => 'view-translations', 'group' => 'Translation Management', 'description' => 'View translations and translation progress'],
            ['name' => 'Manage Translations', 'slug' => 'manage-translations', 'group' => 'Translation Management', 'description' => 'Create, edit, and manage content translations'],
            ['name' => 'Delete Translations', 'slug' => 'delete-translations', 'group' => 'Translation Management', 'description' => 'Delete translations'],
            ['name' => 'Manage Fonts', 'slug' => 'manage-fonts', 'group' => 'Font Management', 'description' => 'Full font management access'],

            // Settings
            ['name' => 'View Settings', 'slug' => 'view-settings', 'group' => 'Settings', 'description' => 'View application settings'],
            ['name' => 'Edit Settings', 'slug' => 'edit-settings', 'group' => 'Settings', 'description' => 'Edit application settings'],
            ['name' => 'Manage Settings', 'slug' => 'manage-settings', 'group' => 'Settings', 'description' => 'Full settings management access'],
            ['name' => 'View Personalisation', 'slug' => 'view-personalisation', 'group' => 'Settings', 'description' => 'View personalisation settings'],
            ['name' => 'View Login History', 'slug' => 'view-login-history', 'group' => 'Settings', 'description' => 'View user login history'],
            ['name' => 'View Audits', 'slug' => 'view-audits', 'group' => 'Settings', 'description' => 'View audit logs'],
            ['name' => 'Manage Backups', 'slug' => 'manage-backups', 'group' => 'Settings', 'description' => 'Create and manage system backups'],

            // System
            ['name' => 'Access Admin', 'slug' => 'access-admin', 'group' => 'System', 'description' => 'Access admin panel'],
            ['name' => 'View Dashboard', 'slug' => 'view-dashboard', 'group' => 'System', 'description' => 'View admin dashboard'],

            // Content-Type Builder (admin-only)
            ['name' => 'Manage Content Types', 'slug' => 'manage-content-types', 'group' => 'System', 'description' => 'Access and manage the Content-Type Builder (Super Admin & Admin only)'],

            // Appearance (admin-only)
            ['name' => 'Manage Appearance', 'slug' => 'manage-appearance', 'group' => 'Settings', 'description' => 'Access Themes, Menus, Fonts, and Templates (Super Admin & Admin only)'],

            // Content Manager
            ['name' => 'Access Content Manager', 'slug' => 'access-content-manager', 'group' => 'Content Management', 'description' => 'Access the Content Manager section'],
        ];

        foreach ($permissions as $index => $permission) {
            Permission::firstOrCreate(
                ['slug' => $permission['slug']], // Find by slug
                [
                    'name' => $permission['name'],
                    'description' => $permission['description'],
                    'group' => $permission['group'],
                    'is_active' => true,
                    'sort_order' => $index, // Existing logic for sort_order
                ]
            );
        }

        // Create roles
        $roles = [
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Full access to all system features',
                'color' => '#ef4444',
                'is_default' => false,
                'is_active' => true,
                'sort_order' => 1,
                'level' => 1, // Highest privilege level
                'permissions' => 'all', // Special case for all permissions
            ],
            [
                'name' => 'Admin',
                'slug' => 'admin',
                'description' => 'Administrative access to most features',
                'color' => '#f59e0b',
                'is_default' => false,
                'is_active' => true,
                'sort_order' => 2,
                'level' => 2,
                'permissions' => [
                    'access-admin', 'view-dashboard',
                    'manage-content-types', // Admin can manage content-type builder
                    'manage-appearance',    // Admin can manage appearance
                    'access-content-manager',
                    'view-users', 'create-users', 'edit-users', 'delete-users',
                    'view-roles', 'create-roles', 'edit-roles', 'delete-roles', 'manage-roles',
                    'view-permissions', 'manage-permissions',
                    'view-posts', 'create-posts', 'edit-posts', 'delete-posts', 'publish-posts',
                    'view-pages', 'create-pages', 'edit-pages', 'delete-pages', 'publish-pages',
                    'view-media', 'upload-media', 'edit-media', 'delete-media',
                    'view-fonts', 'upload-fonts', 'edit-fonts', 'delete-fonts', 'manage-fonts',
                    'view-settings', 'edit-settings', 'manage-settings', 'view-personalisation', 'view-login-history', 'view-audits', 'manage-backups',
                    'view-categories', 'create-categories', 'edit-categories', 'delete-categories',
                    'view-tags', 'create-tags', 'edit-tags', 'delete-tags',
                    'view-languages', 'manage-languages', 'delete-languages',
                    'view-translations', 'manage-translations', 'delete-translations',
                ]
            ],
            [
                'name' => 'Editor',
                'slug' => 'editor',
                'description' => 'Can create and edit content, and manage related taxonomies', // Updated description
                'color' => '#10b981',
                'is_default' => false,
                'is_active' => true,
                'sort_order' => 3,
                'level' => 3,
                'permissions' => [
                    'access-admin', 'view-dashboard',
                    'access-content-manager',
                    'view-posts', 'create-posts', 'edit-posts', 'delete-posts', 'publish-posts',
                    'view-pages', 'create-pages', 'edit-pages', 'delete-pages', 'publish-pages',
                    'view-media', 'upload-media', 'edit-media', 'delete-media',
                    'view-fonts', 'upload-fonts', 'edit-fonts',
                    'view-categories', 'create-categories', 'edit-categories', 'delete-categories',
                    'view-tags', 'create-tags', 'edit-tags', 'delete-tags',
                ]
            ],
            [
                'name' => 'Author',
                'slug' => 'author',
                'description' => 'Can create and edit own content',
                'color' => '#3b82f6',
                'is_default' => false,
                'is_active' => true,
                'sort_order' => 4,
                'level' => 4,
                'permissions' => [
                    'access-admin', 'view-dashboard',
                    'access-content-manager',
                    'view-posts', 'create-posts', 'edit-posts', 'delete-posts',
                    'view-media', 'upload-media', 'edit-media',
                    'view-categories',
                    'view-tags',
                ]
            ],
            [
                'name' => 'Contributor',
                'slug' => 'contributor',
                'description' => 'Can create content but cannot publish',
                'color' => '#8b5cf6',
                'is_default' => false,
                'is_active' => true,
                'sort_order' => 5,
                'level' => 5,
                'permissions' => [
                    'access-admin', 'view-dashboard',
                    'access-content-manager',
                    'view-posts', 'create-posts',
                    'view-media', 'upload-media',
                    'view-categories',
                    'view-tags',
                ]
            ],
            [
                'name' => 'Subscriber',
                'slug' => 'subscriber',
                'description' => 'Basic user access',
                'color' => '#6b7280',
                'is_default' => true,
                'is_active' => true,
                'sort_order' => 6,
                'level' => 6,
                'permissions' => [
                    'view-dashboard',
                ]
            ],
        ];

        foreach ($roles as $roleData) {
            $role = CmsRole::firstOrCreate(
                ['slug' => $roleData['slug']],
                [
                    'name' => $roleData['name'],
                    'description' => $roleData['description'],
                    'color' => $roleData['color'],
                    'is_default' => $roleData['is_default'],
                    'is_active' => $roleData['is_active'],
                    'sort_order' => $roleData['sort_order'],
                    'level' => $roleData['level'],
                ]
            );

            if (! $role->wasRecentlyCreated) {
                continue;
            }

            // Assign permissions to role
            if ($roleData['permissions'] === 'all') {
                // Assign all permissions to Super Admin
                $allPermissions = Permission::all();
                $role->permissions()->sync($allPermissions->pluck('id')->toArray());
            } else {
                // Assign specific permissions
                $permissions = Permission::whereIn('slug', $roleData['permissions'])->get();
                $role->permissions()->sync($permissions->pluck('id')->toArray());
            }
        }

        $this->command->info('Roles and permissions seeded successfully!');
    }
}
