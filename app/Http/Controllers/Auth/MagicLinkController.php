<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Enums\AccountStatus;
use App\Mail\MagicLoginLink;
use App\Models\User;
use App\Services\AuthRedirectService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Inertia\Inertia;

use function Illuminate\Support\defer;

class MagicLinkController extends Controller
{
    protected function checkPasswordlessEnabled()
    {
        $passwordlessEnabled = Cache::rememberForever('passwordless_login', function () {
            return DB::table('settings')->value('passwordless_login') ?? true;
        });

        if (!$passwordlessEnabled) {
            abort(404, 'Passwordless login is disabled.');
        }
    }


    public function create()
    {
        $this->checkPasswordlessEnabled();
        return Inertia::render('auth/RegisterMagicLink');
    }

    public function createLogin()
    {
        $this->checkPasswordlessEnabled();
        return Inertia::render('auth/LoginMagicLink');
    }


    public function store(Request $request)
    {
        $this->checkPasswordlessEnabled();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
        ]);

        // first_name is required; the magic-link form asks for one name, so split it.
        [$firstName, $lastName] = array_pad(preg_split('/\s+/', trim($validated['name']), 2) ?: [], 2, '');

        $user = User::create([
            'name' => $validated['name'],
            'first_name' => $firstName,
            'last_name' => $lastName,
            'email' => $validated['email'],
            // The column is required; this account signs in by email link, so nobody knows this one.
            'password' => Hash::make(Str::random(64)),
            'email_verified_at' => now(),
            'account_status' => AccountStatus::Pending->value,
        ]);

        // No role until an admin approves the account and chooses one (decision F6).
        $this->sendLoginLink($user, true);

        session()->flash('success', 'Account created! Check your email for the login link.');
        return back();
    }


    public function login(Request $request)
    {
        $this->checkPasswordlessEnabled();

        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        // Same response whether or not the account exists, so the form can't be used to discover emails.
        if ($user) {
            $this->sendLoginLink($user, false);
        }

        session()->flash('success', 'If an account exists for that email, we have sent it a magic login link.');
        return back();
    }


    protected function sendLoginLink(User $user, bool $isNewUser = false)
    {
        $this->checkPasswordlessEnabled();

        $token = Str::random(64);
        Cache::put("magic_link:{$token}", $user->id, now()->addMinutes(10));

        $url = URL::temporarySignedRoute(
            'magic.login.authenticate',
            now()->addMinutes(10),
            ['token' => $token]
        );

        // Sent after the response has gone out, so the response takes the same time whether or not
        // the account exists (and needs no queue worker).
        defer(fn () => Mail::to($user)->send(new MagicLoginLink($url, $isNewUser)));
    }


    public function authenticate(Request $request)
    {
        $this->checkPasswordlessEnabled();

        if (!$request->hasValidSignature()) {
            return redirect()->route('login')
                ->with('error', 'This magic link has expired. Please request a new one.');
        }

        // pull() consumes the token so each link signs in exactly once.
        $userId = Cache::pull("magic_link:{$request->token}");

        if (!$userId) {
            return redirect()->route('login')
                ->with('error', 'This magic link has expired or is invalid. Please request a new one.');
        }

        $user = User::findOrFail($userId);

        auth()->guard('web')->login($user);
        $request->session()->regenerate();

        return AuthRedirectService::afterAuthentication($user)
            ->with('success', 'Welcome back! You have been successfully logged in.');
    }
}
