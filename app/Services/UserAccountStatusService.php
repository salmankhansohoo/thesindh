<?php

namespace App\Services;

use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class UserAccountStatusService
{
    public function __construct(
        protected UserContentVisibilityService $contentVisibility,
    ) {}

    public function approve(User $user, ?int $approvedBy = null): User
    {
        $actorId = $approvedBy ?? Auth::id();

        $user->forceFill([
            'account_status' => AccountStatus::Approved->value,
            'approved_at' => now(),
            'approved_by' => $actorId,
            'suspended_content_visibility' => null,
            'account_status_changed_at' => now(),
            'account_status_changed_by' => $actorId,
        ])->save();

        $this->contentVisibility->flushCache();

        return $user;
    }

    public function reject(
        User $user,
        ?SuspendedContentVisibility $contentVisibility = null,
        ?int $changedBy = null,
    ): User {
        $actorId = $changedBy ?? Auth::id();
        $visibility = $contentVisibility ?? $this->contentVisibility->defaultVisibility();

        $user->forceFill([
            'account_status' => AccountStatus::Rejected->value,
            'approved_at' => null,
            'approved_by' => null,
            'suspended_content_visibility' => $visibility->value,
            'account_status_changed_at' => now(),
            'account_status_changed_by' => $actorId,
        ])->save();

        $this->contentVisibility->flushCache();

        return $user;
    }

    public function suspend(
        User $user,
        ?SuspendedContentVisibility $contentVisibility = null,
        ?int $changedBy = null,
    ): User {
        $actorId = $changedBy ?? Auth::id();
        $visibility = $contentVisibility ?? $this->contentVisibility->defaultVisibility();

        $user->forceFill([
            'account_status' => AccountStatus::Suspended->value,
            'suspended_content_visibility' => $visibility->value,
            'account_status_changed_at' => now(),
            'account_status_changed_by' => $actorId,
        ])->save();

        $this->contentVisibility->flushCache();

        return $user;
    }

    public function unsuspend(User $user, ?int $changedBy = null): User
    {
        return $this->approve($user, $changedBy);
    }

    public function updateContentVisibility(
        User $user,
        SuspendedContentVisibility $visibility,
        ?int $changedBy = null,
    ): User {
        $actorId = $changedBy ?? Auth::id();

        $user->forceFill([
            'suspended_content_visibility' => $visibility->value,
            'account_status_changed_at' => now(),
            'account_status_changed_by' => $actorId,
        ])->save();

        $this->contentVisibility->flushCache();

        return $user;
    }
}
