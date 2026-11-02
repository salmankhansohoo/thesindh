<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Module allocation (roles plan §5): which modules a role or a single user may use, optionally
 * limited to some content types, with user-level denials and expiry. A role with no rows for a
 * module is not limited in it.
 *
 * Each role's JSON content_type_permissions becomes rows here ("*" = all types). The JSON column
 * stays for now and is dropped once nothing reads it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('module_allocations', function (Blueprint $table) {
            $table->id();
            $table->string('subject_type', 10); // role | user
            $table->unsignedBigInteger('subject_id');
            $table->string('module', 40);
            $table->foreignId('content_type_id')->nullable()->constrained('content_types')->cascadeOnDelete();
            // content_type_id or 0, so "all types" counts once in the unique key (MySQL doesn't allow a
            // generated column here because content_type_id cascades on delete; the model fills it).
            $table->unsignedBigInteger('scope_key')->default(0);
            $table->string('effect', 5)->default('allow'); // allow | deny
            $table->timestamp('expires_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['subject_type', 'subject_id', 'module', 'scope_key'], 'module_allocations_unique');
            $table->index(['subject_type', 'subject_id']);
        });

        $typeIds = DB::table('content_types')->pluck('id', 'api_id');

        foreach (DB::table('cms_roles')->whereNotNull('content_type_permissions')->get(['id', 'content_type_permissions']) as $role) {
            $map = json_decode((string) $role->content_type_permissions, true);
            if (! is_array($map) || $map === []) {
                continue;
            }

            foreach (array_keys($map) as $apiId) {
                $typeId = $apiId === '*' ? null : ($typeIds[$apiId] ?? false);
                if ($typeId === false) {
                    continue; // type no longer exists
                }

                DB::table('module_allocations')->insertOrIgnore([
                    'subject_type' => 'role',
                    'subject_id' => $role->id,
                    'module' => 'content',
                    'content_type_id' => $typeId,
                    'scope_key' => $typeId ?? 0,
                    'effect' => 'allow',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('module_allocations');
    }
};
