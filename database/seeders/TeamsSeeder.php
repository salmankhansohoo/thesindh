<?php

namespace Database\Seeders;

use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Creates the default editorial teams that do not exist yet (matched by slug).
 * Existing teams and their members are never changed, so it is safe to run any time.
 */
class TeamsSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Creating missing teams...');

        // Demo owners exist on development data; on a live site the primary super admin owns the teams.
        $fallbackOwner = User::find(1) ?? User::orderBy('id')->first();
        if (! $fallbackOwner) {
            $this->command->error('No users found. Create an admin user first.');

            return;
        }

        $owner = fn (string $email) => User::where('email', $email)->first() ?? $fallbackOwner;
        $adminUser = $owner('admin@example.com');
        $editorUser = $owner('editor@example.com');
        $authorUser = $owner('author@example.com');

        // Create teams
        $teams = [
            [
                'name' => 'Development Team',
                'slug' => 'development-team',
                'description' => 'Core development team responsible for building and maintaining the platform',
                'owner_id' => $adminUser->id,
                'is_active' => true,
                'settings' => [
                    'allow_public_join' => false,
                    'auto_assign_role' => 'contributor',
                    'team_visibility' => 'private',
                ],
            ],
            [
                'name' => 'Content Team',
                'slug' => 'content-team',
                'description' => 'Editorial team responsible for creating and managing content',
                'owner_id' => $editorUser->id,
                'is_active' => true,
                'settings' => [
                    'allow_public_join' => true,
                    'auto_assign_role' => 'author',
                    'team_visibility' => 'public',
                ],
            ],
            [
                'name' => 'Marketing Team',
                'slug' => 'marketing-team',
                'description' => 'Marketing and promotion team',
                'owner_id' => $authorUser->id,
                'is_active' => true,
                'settings' => [
                    'allow_public_join' => false,
                    'auto_assign_role' => 'contributor',
                    'team_visibility' => 'public',
                ],
            ],
            [
                'name' => 'Support Team',
                'slug' => 'support-team',
                'description' => 'Customer support and community management',
                'owner_id' => $editorUser->id,
                'is_active' => true,
                'settings' => [
                    'allow_public_join' => true,
                    'auto_assign_role' => 'contributor',
                    'team_visibility' => 'public',
                ],
            ],
            [
                'name' => 'QA Team',
                'slug' => 'qa-team',
                'description' => 'Quality assurance and testing team',
                'owner_id' => $adminUser->id,
                'is_active' => true,
                'settings' => [
                    'allow_public_join' => false,
                    'auto_assign_role' => 'contributor',
                    'team_visibility' => 'private',
                ],
            ],
        ];

        $created = 0;
        foreach ($teams as $teamData) {
            $team = Team::firstOrCreate(
                ['slug' => $teamData['slug']],
                $teamData
            );

            if ($team->wasRecentlyCreated) {
                $created++;
                $this->command->info('✓ Team created: '.$team->name);
            }
        }

        $this->command->info($created ? "Created {$created} team(s)." : 'All default teams already exist.');
    }
}
