<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountApproved
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::user();

        if (! $user) {
            return redirect()->route('login');
        }

        if ($user->isAccountPending()) {
            return redirect()->route('account.pending');
        }

        if ($user->isAccountRejected()) {
            return redirect()->route('account.rejected');
        }

        if ($user->isAccountSuspended()) {
            return redirect()->route('account.suspended');
        }

        return $next($request);
    }
}
