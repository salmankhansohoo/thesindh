<?php

namespace Database\Seeders;

use App\Models\MediaFolder;
use App\Models\User; // Import User model
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB; // Import DB facade for transaction

class MediaFolderSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Ensure a default user exists, or create one if necessary.
        // This is important because media_folders.user_id is not nullable.
        $user = User::first(); // Get the first user
        if (!$user) {
            // Optionally, create a default user if none exists.
            // For this example, we'll assume a user with ID 1 exists or is created by UserSeeder.
            // If UserSeeder runs before this, $user = User::find(1); would be more specific.
            // If you have a UserFactory, you could use: $user = User::factory()->create();
            // For now, we'll throw an exception if no user is found, to make it explicit.
            if (app()->environment('local', 'testing')) {
                $user = User::factory()->create([
                    'name' => 'Default Admin',
                    'email' => 'admin@example.com',
                ]);
            } else {
                $this->command->error('No users found. Please seed users before running MediaFolderSeeder or ensure a user with ID 1 exists.');
                return;
            }
        }

        // Create a default root folder
        MediaFolder::firstOrCreate(
            ['name' => 'Media Library', 'parent_id' => null, 'user_id' => $user->id],
            ['path' => '/'] // Path for the root folder
        );
    }
}
