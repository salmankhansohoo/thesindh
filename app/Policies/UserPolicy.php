<?php

namespace App\Policies;

use App\Models\User;

/**
 * Who may act on which user account. Super Admins pass every check (Gate::before);
 * everyone else may only act on users of a lower rank (see User::ROLE_RANKS), so no one
 * can take over an equal or more powerful account.
 */
class UserPolicy
{
    /**
     * Edit a user's details. Everyone may edit their own.
     */
    public function update(User $actor, User $target): bool
    {
        return $actor->is($target) || $this->outranks($actor, $target);
    }

    /**
     * Delete, suspend, reject, approve, change roles or permissions.
     */
    public function manage(User $actor, User $target): bool
    {
        return ! $actor->is($target) && $this->outranks($actor, $target);
    }

    private function outranks(User $actor, User $target): bool
    {
        return $actor->rank() < $target->rank();
    }
}
