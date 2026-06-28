<?php

use Database\Seeders\RolePermissionSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('cms_roles') || ! Schema::hasTable('permissions') || ! Schema::hasTable('cms_role_permissions')) {
            return;
        }

        (new RolePermissionSeeder())->run();
    }

    public function down(): void
    {
        // Non-destructive permission sync.
    }
};
