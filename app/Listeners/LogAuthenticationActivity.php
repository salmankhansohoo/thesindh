<?php

namespace App\Listeners;

use App\Models\LoginHistory;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\Failed;
use Illuminate\Http\Request;
use Illuminate\Events\Dispatcher;

class LogAuthenticationActivity
{
    protected Request $request;

    /**
     * Create the event listener.
     */
    public function __construct(Request $request)
    {
        $this->request = $request;
    }

    /**
     * Handle successful login events.
     */
    public function handleLogin(Login $event): void
    {
        $user = $event->user;
        LoginHistory::create([
            'user_type' => get_class($user),
            'user_id' => $user->id,
            'ip_address' => $this->request->ip(),
            'user_agent' => $this->request->userAgent(),
            'login_successful' => true,
            'login_at' => now(),
        ]);
    }

    /**
     * Handle failed login events.
     */
    public function handleFailedLogin(Failed $event): void
    {
        LoginHistory::create([
            'user_type' => $event->guard,
            'user_id' => $event->user?->id,
            'ip_address' => $this->request->ip(),
            'user_agent' => $this->request->userAgent(),
            'login_successful' => false,
            'login_at' => now(),
        ]);
    }

    /**
     * Handle user logout events.
     */
    public function handleLogout(Logout $event): void
    {
        $user = $event->user;
        if ($user) {
            $login = LoginHistory::where('user_id', $user->id)
                ->where('user_type', get_class($user))
                ->latest('login_at')
                ->first();

            if ($login) {
                $login->update(['logout_at' => now()]);
            }
        }
    }

    /**
     * Register the listeners for the subscriber.
     *
     * @param  \Illuminate\Events\Dispatcher  $events
     * @return void
     */
    public function subscribe($events): void
    {
        $events->listen(
            Login::class,
            [LogAuthenticationActivity::class, 'handleLogin']
        );

        $events->listen(
            Logout::class,
            [LogAuthenticationActivity::class, 'handleLogout']
        );

        $events->listen(
            Failed::class,
            [LogAuthenticationActivity::class, 'handleFailedLogin']
        );
    }
}
