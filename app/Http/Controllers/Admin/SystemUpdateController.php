<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\UpdateBlocked;
use App\Http\Controllers\Controller;
use App\Services\DatabaseInspector;
use App\Services\SeederPreview;
use App\Services\SystemUpdateService;
use Illuminate\Http\JsonResponse;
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
    public function __construct(private SystemUpdateService $updates, private DatabaseInspector $inspector) {}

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
            'migrations' => $this->inspector->migrations(),
            'seederFiles' => $this->inspector->seeders(),
            'schemaDrift' => $this->inspector->schemaDrift(),
            'history' => $this->inspector->history(),
            'historyEnabled' => $this->inspector->hasRunTable(),
        ]);
    }

    /**
     * What a default-data seeder would create or change right now (dry run, always rolled back).
     */
    public function preview(Request $request, SeederPreview $preview): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        $validated = $request->validate([
            'seeder' => ['required', 'string', Rule::in(array_keys($this->updates->seeders()))],
        ]);

        try {
            return response()->json($preview->preview($validated['seeder']));
        } catch (Throwable $e) {
            return response()->json(['message' => $this->failureMessage('The preview could not be made.', $e)], 409);
        }
    }

    /**
     * Source of one migration or seeder file, for the expandable rows. Looked up by name only.
     */
    public function source(Request $request): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        $validated = $request->validate([
            'type' => ['required', Rule::in(['migration', 'seeder'])],
            'name' => ['required', 'string', 'max:255'],
        ]);

        $file = $this->inspector->source($validated['type'], $validated['name']);
        abort_unless($file, 404);

        return response()->json($file);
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
        } catch (UpdateBlocked $e) {
            return redirect()->route('admin.system.updates')->with('error', $e->getMessage());
        } catch (Throwable $e) {
            // The exception (SQL, paths) goes to the log; the screen gets a plain message.
            $message = $this->failureMessage('The update failed and was stopped.', $e);

            return redirect()->route('admin.system.updates')
                ->with('error', $message)
                ->with('system_update_output', $message);
        }

        return redirect()->route('admin.system.updates')
            ->with('success', $success)
            ->with('system_update_output', trim($output));
    }

    private function authorizeSuperAdmin(Request $request): void
    {
        $user = $request->user();

        abort_unless($user && $user->isSuperAdmin(), 403, 'Only a super admin can run database updates.');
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
