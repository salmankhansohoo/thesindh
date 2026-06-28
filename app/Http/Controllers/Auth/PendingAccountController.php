<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuthRedirectService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class PendingAccountController extends Controller
{
    public function pending(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->isAccountApproved()) {
            return AuthRedirectService::afterAuthentication($user);
        }

        if ($user->isAccountRejected()) {
            return redirect()->route('account.rejected');
        }

        if ($user->isAccountSuspended()) {
            return redirect()->route('account.suspended');
        }

        return Inertia::render('auth/account-pending', [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function rejected(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->isAccountApproved()) {
            return AuthRedirectService::afterAuthentication($user);
        }

        if ($user->isAccountPending()) {
            return redirect()->route('account.pending');
        }

        return Inertia::render('auth/account-rejected', [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function suspended(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->isAccountApproved()) {
            return AuthRedirectService::afterAuthentication($user);
        }

        if ($user->isAccountPending()) {
            return redirect()->route('account.pending');
        }

        if ($user->isAccountRejected()) {
            return redirect()->route('account.rejected');
        }

        return Inertia::render('auth/account-suspended', [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
