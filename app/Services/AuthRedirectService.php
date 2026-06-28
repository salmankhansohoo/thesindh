<?php

namespace App\Services;

use App\Enums\AccountStatus;
use App\Models\User;
use Illuminate\Http\RedirectResponse;

class AuthRedirectService
{
    public static function afterAuthentication(User $user, ?string $destinationQuery = null): RedirectResponse
    {
        $status = $user->accountStatus();

        if ($status->requiresStatusPage()) {
            $routeName = $status->statusRouteName();
            if ($routeName) {
                return redirect()->route($routeName);
            }
        }

        if ($user->hasPermission('access-admin')) {
            $destination = route('admin.dashboard', absolute: false).($destinationQuery ?? '');

            return redirect()->intended($destination);
        }

        $destination = route('home', absolute: false).($destinationQuery ?? '');

        return redirect()->intended($destination);
    }
}
