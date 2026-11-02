<?php

use App\Services\Access\DefaultRoles;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Permissions now come from code as module.action (App\Services\Access\PermissionRegistry). The
 * new ones are added next to the old slugs, which stay until milestone 2.4 moves roles over, and
 * the roles added in 2.1 (Managing Editor, Section Editor, Reviewer, Translator, Researcher,
 * Media Manager, SEO Manager, Viewer) are created with their default permissions.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('permissions', function (Blueprint $table) {
            $table->string('module', 40)->nullable()->after('group')->index();
            $table->string('action', 40)->nullable()->after('module');
        });

        DefaultRoles::install();
    }

    public function down(): void
    {
        Schema::table('permissions', function (Blueprint $table) {
            $table->dropIndex(['module']);
            $table->dropColumn(['module', 'action']);
        });
    }
};
