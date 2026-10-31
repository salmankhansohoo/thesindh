<?php

namespace App\Providers;

use App\Models\User;
use App\Models\Permission;
use App\Models\Team;
use App\Policies\ContentEntryPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthorizationServiceProvider extends ServiceProvider
{
    /**
     * The model to policy mappings for the application.
     *
     * @var array<class-string, class-string>
     */
    protected $policies = [
        // 'App\Models\Model' => 'App\Policies\ModelPolicy',
    ];

    /**
     * Register any authentication / authorization services.
     */
    public function boot(): void
    {
        $this->registerPolicies();

        // Content entries are table rows, not models, so their abilities are named gates.
        foreach (['create', 'update', 'publish', 'delete', 'forceDelete', 'updateSingle', 'manageCollection', 'manageTaxonomy'] as $ability) {
            Gate::define("content.{$ability}", [ContentEntryPolicy::class, $ability]);
        }

        // Define a gate for checking permissions
        Gate::define('permission', function (User $user, string $permission, Team $team = null) {
            return $user->hasPermission($permission, $team);
        });

        // Define a gate for checking roles
        Gate::define('role', function (User $user, string $role, Team $team = null) {
            return $user->hasRole($role, $team);
        });

        // Define a gate for checking any permission
        Gate::define('any-permission', function (User $user, array $permissions, Team $team = null) {
            return $user->hasAnyPermission($permissions, $team);
        });

        // Define a gate for checking all permissions
        Gate::define('all-permissions', function (User $user, array $permissions, Team $team = null) {
            return $user->hasAllPermissions($permissions, $team);
        });

        // Define a gate for checking any role
        Gate::define('any-role', function (User $user, array $roles, Team $team = null) {
            return $user->hasAnyRole($roles, $team);
        });

        // Define a gate for checking all roles
        Gate::define('all-roles', function (User $user, array $roles, Team $team = null) {
            return $user->hasAllRoles($roles, $team);
        });

        // Define a gate for team ownership
        Gate::define('own-team', function (User $user, Team $team) {
            return $user->ownsTeam($team);
        });

        // Define a gate for team membership
        Gate::define('team-member', function (User $user, Team $team) {
            return $user->isMemberOf($team);
        });

        // Register dynamic gates for all permissions
        $this->registerDynamicPermissionGates();

        // Common admin permissions
        Gate::define('access-admin', function (User $user) {
            return $user->hasAnyRole(['admin', 'editor', 'manager']);
        });

        Gate::define('manage-users', function (User $user, Team $team = null) {
            return $user->hasPermission('manage-users', $team) ||
                   $user->hasRole('admin', $team);
        });

        Gate::define('manage-roles', function (User $user, Team $team = null) {
            return $user->hasPermission('manage-roles', $team) ||
                   $user->hasRole('admin', $team);
        });

        Gate::define('manage-permissions', function (User $user, Team $team = null) {
            return $user->hasPermission('manage-permissions', $team) ||
                   $user->hasRole('admin', $team);
        });

        Gate::define('manage-teams', function (User $user) {
            return $user->hasPermission('manage-teams') ||
                   $user->hasRole('admin');
        });
    }

    /**
     * Register dynamic gates for all permissions in the database.
     */
    protected function registerDynamicPermissionGates(): void
    {
        try {
            // Register gates for permissions, including during tests
            $permissions = Permission::active()->get();

            foreach ($permissions as $permission) {
                Gate::define($permission->slug, function (User $user, Team $team = null) use ($permission) {
                    return $user->hasPermission($permission->slug, $team);
                });
            }
        } catch (\Exception $e) {
            // Ignore errors during migration or when tables don't exist yet
        }
    }
}
