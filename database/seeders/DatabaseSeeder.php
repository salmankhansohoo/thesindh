<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // \App\Models\User::factory(10)->create();

        $this->call([
            RolePermissionSeeder::class, // Add this first
            UsersSeeder::class, // Comprehensive user seeder with proper tracking
            TeamsSeeder::class, // New teams seeder
            LanguageSeeder::class, // Language system seeder
            NavigationSeeder::class, // New navigation seeder
            CmsSettingSeeder::class,
            GlobalSettingSeeder::class, // Ensure this line is present and uncommented
            MediaFolderSeeder::class, // Added MediaFolderSeeder
            FontSeeder::class, // Added FontSeeder for importing local fonts
            DefaultContentTypesSeeder::class, // Default Pages and Posts content types
            // BhurgriFontPackSeeder::class, // Bhurgri.com font pack - run separately when needed
            // UserSeeder::class, // Commented out - replaced by UsersSeeder
            // NavigationMenuSeeder::class, // Example: Keep others commented if not ready
            // NavigationItemSeeder::class,
            // PageSeeder::class,
        ]);
    }
}
