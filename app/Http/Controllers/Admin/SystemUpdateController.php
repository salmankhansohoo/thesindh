<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\SystemUpdateService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Admin › Settings › Database updates — run migrations and default-data seeders from the browser.
 */
class SystemUpdateController extends Controller
{
    public function __construct(private SystemUpdateService $updates) {}

    public function index(Request $request): Response
    {
        $this->authorizeSuperAdmin($request);

        return Inertia::render('Admin/System/Updates', [
            'pendingMigrations' => $this->updates->pendingMigrations(),
            'seeders' => collect($this->updates->seeders())
                ->map(fn (array $seeder, string $key) => [
                    'key' => $key,
                    'label' => $seeder['label'],
                    'description' => $seeder['description'],
                    'mode' => $seeder['mode'],
                ])
                ->values(),
            'output' => session('system_update_output'),
        ]);
    }

    public function migrate(Request $request): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        if ($redirect = $this->requireRecentPassword($request)) {
            return $redirect;
        }

        return $this->run(fn () => $this->updates->runMigrations(), 'Database updated.');
    }

    public function seed(Request $request): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        if ($redirect = $this->requireRecentPassword($request)) {
            return $redirect;
        }

        $seeders = $this->updates->seeders();
        $validated = $request->validate([
            'seeder' => ['required', 'string', Rule::in(array_keys($seeders))],
            // "reset" seeders overwrite data, so the admin must type RESET to confirm.
            'confirm' => [Rule::requiredIf(fn () => ($seeders[$request->input('seeder')]['mode'] ?? null) === 'reset'), 'nullable', 'in:RESET'],
        ]);

        $label = $seeders[$validated['seeder']]['label'];

        return $this->run(fn () => $this->updates->runSeeder($validated['seeder']), "{$label}: defaults applied.");
    }

    private function run(callable $task, string $success): RedirectResponse
    {
        try {
            $output = $task();
        } catch (Throwable $e) {
            report($e);

            return redirect()->route('admin.system.updates')
                ->with('error', 'Update failed: '.$e->getMessage())
                ->with('system_update_output', $e->getMessage());
        }

        return redirect()->route('admin.system.updates')
            ->with('success', $success)
            ->with('system_update_output', trim($output));
    }

    private function authorizeSuperAdmin(Request $request): void
    {
        $user = $request->user();

        abort_unless($user && ($user->id === 1 || $user->hasRole('super-admin')), 403, 'Only a super admin can run database updates.');
    }

    /**
     * The page itself sits behind password.confirm; if that confirmation has since expired,
     * send the admin back to the page (a GET) so they can confirm again.
     */
    private function requireRecentPassword(Request $request): ?RedirectResponse
    {
        $confirmedAt = (int) $request->session()->get('auth.password_confirmed_at', 0);

        if (time() - $confirmedAt > (int) config('auth.password_timeout', 10800)) {
            return redirect()->route('admin.system.updates');
        }

        return null;
    }
}
