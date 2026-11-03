<?php

use App\Services\Access\RolesMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Log;

/**
 * Milestone 2.4: roles get the new permissions their old ones map to (old rows stay for rollback),
 * Managing Editor and Viewer from 2.1 merge into "editor" and "subscriber", and people with
 * several roles keep only the highest one (decision A7). See `php artisan access:migrate --dry-run`.
 */
return new class extends Migration
{
    public function up(): void
    {
        $plan = app(RolesMigration::class)->apply();

        Log::notice('Roles moved to the new permissions', [
            'roles' => array_keys($plan['roles']),
            'merged' => array_keys($plan['merges']),
            'single_role' => $plan['single_role'],
        ]);
    }

    public function down(): void
    {
        // The old permission rows were kept, so rolling back only needs the code that reads them.
        // Removed extra roles are listed in the log entry written by up().
    }
};
