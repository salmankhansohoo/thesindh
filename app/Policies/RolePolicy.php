<?php

namespace App\Policies;

use App\Models\CmsRole;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Escalation rules for roles (roles plan §7): only a Super Admin changes the Super Admin role,
 * nobody changes a role they hold, and nobody grants a permission they don't hold themselves.
 * (Super Admins pass every check through Gate::before.)
 */
class RolePolicy
{
    /**
     * Create a role (null) or change one, giving it these permissions.
     *
     * @param  list<string>  $permissionSlugs
     */
    public function change(User $user, ?CmsRole $role, array $permissionSlugs = [], bool $allowHeldRole = false): Response
    {
        if ($role?->slug === 'super-admin') {
            return Response::deny('Only a super admin can change the super admin role.');
        }

        if ($role && ! $allowHeldRole && $role->users()->whereKey($user->id)->exists()) {
            return Response::deny('You cannot change a role that is assigned to you.');
        }

        foreach ($permissionSlugs as $slug) {
            if (! $user->hasPermission($slug)) {
                return Response::deny("You cannot grant the \"{$slug}\" permission because you do not hold it.");
            }
        }

        return Response::allow();
    }
}
