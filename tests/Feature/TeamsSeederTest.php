<?php

namespace Tests\Feature;

use App\Models\Team;
use App\Models\User;
use App\Models\UserRole;
use Database\Seeders\TeamsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TeamsSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_only_creates_missing_teams_and_never_adds_members(): void
    {
        // A live site: one admin, none of the demo accounts.
        $admin = User::factory()->create();

        $this->seed(TeamsSeeder::class);

        $this->assertSame(5, Team::count());
        $this->assertSame([$admin->id], Team::pluck('owner_id')->unique()->values()->all());
        $this->assertSame(0, UserRole::whereNotNull('team_id')->count());

        // Running again changes nothing.
        Team::where('slug', 'qa-team')->update(['description' => 'Edited by an admin']);
        $this->seed(TeamsSeeder::class);

        $this->assertSame(5, Team::count());
        $this->assertSame(0, UserRole::whereNotNull('team_id')->count());
        $this->assertSame('Edited by an admin', Team::where('slug', 'qa-team')->value('description'));
    }

    public function test_it_recreates_only_a_deleted_team(): void
    {
        User::factory()->create();
        $this->seed(TeamsSeeder::class);
        Team::where('slug', 'support-team')->delete();

        $this->seed(TeamsSeeder::class);

        $this->assertSame(5, Team::count());
        $this->assertTrue(Team::where('slug', 'support-team')->exists());
    }
}
