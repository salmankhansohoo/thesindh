<?php

namespace Database\Seeders;

use App\Models\Team;
use App\Models\User;
use App\Models\CmsRole;
use Illuminate\Database\Seeder;

class TeamsSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Creating teams...');

        // Get some users to be team owners
        $adminUser = User::where('email', 'admin@example.com')->first();
        $editorUser = User::where('email', 'editor@example.com')->first();
        $authorUser = User::where('email', 'author@example.com')->first();

        if (!$adminUser || !$editorUser || !$authorUser) {
            $this->command->error('Users not found. Please run UsersSeeder first.');
            return;
        }

        // Get roles for team assignments
        $editorRole = CmsRole::where('slug', 'editor')->first();
        $authorRole = CmsRole::where('slug', 'author')->first();
        $contributorRole = CmsRole::where('slug', 'contributor')->first();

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
                    'team_visibility' => 'private'
                ]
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
                    'team_visibility' => 'public'
                ]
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
                    'team_visibility' => 'public'
                ]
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
                    'team_visibility' => 'public'
                ]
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
                    'team_visibility' => 'private'
                ]
            ],
        ];

        foreach ($teams as $teamData) {
            $team = Team::firstOrCreate(
                ['slug' => $teamData['slug']],
                $teamData
            );

            $this->command->info('✓ Team created: ' . $team->name);

            // Add some members to teams
            $this->addTeamMembers($team);
        }

        $this->command->info('');
        $this->command->info('Total teams created: ' . Team::count());
    }

    private function addTeamMembers(Team $team)
    {
        // Get various users to add as team members
        $users = User::whereIn('email', [
            'editor2@example.com',
            'author2@example.com',
            'author3@example.com',
            'contributor@example.com',
            'contributor2@example.com'
        ])->get();

        $roles = CmsRole::whereIn('slug', ['editor', 'author', 'contributor'])->get();

        if ($users->isEmpty() || $roles->isEmpty()) {
            return;
        }

        // Add 2-3 random members to each team
        $membersToAdd = $users->random(min(3, $users->count()));

        foreach ($membersToAdd as $user) {
            // Assign a random role to the user in this team
            $role = $roles->random();

            try {
                $team->addMember($user, $role);
                $this->command->info("  ↳ Added {$user->name} as {$role->name} to {$team->name}");
            } catch (\Exception $e) {
                // Skip if user is already a member or other error
            }
        }
    }
}
