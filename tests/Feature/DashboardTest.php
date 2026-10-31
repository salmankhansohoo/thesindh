<?php

use App\Models\CmsRole;
use App\Models\User;

uses(\Illuminate\Foundation\Testing\RefreshDatabase::class);

test('guests are redirected to the login page', function () {
    $this->get('/admin/dashboard')->assertRedirect('/login');
});

test('authenticated users can visit the dashboard', function () {
    $this->withoutVite();
    $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);
    User::factory()->create(); // keep the test user off id 1

    $user = User::factory()->create();
    $user->assignRole(CmsRole::where('slug', 'author')->firstOrFail());

    $this->actingAs($user)->get('/admin/dashboard')->assertOk();
});
