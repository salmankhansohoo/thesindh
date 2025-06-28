<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('cms_roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->string('description')->nullable();
            $table->json('permission_slugs')->nullable(); // Renamed from 'permissions' to avoid conflict
            $table->json('content_type_permissions')->nullable(); // For dynamic content types
            $table->boolean('is_system_role')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->string('color')->nullable();
            $table->boolean('is_default')->default(false);
            $table->integer('sort_order')->default(0);
            $table->integer('level')->default(0);
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
        });

        Schema::create('cms_role_user', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('role_id');
            $table->unsignedBigInteger('user_id');
            $table->timestamps();

            $table->foreign('role_id')->references('id')->on('cms_roles')->onDelete('cascade');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->unique(['role_id', 'user_id']);
        });

        // Insert default CMS roles similar to Strapi
        DB::table('cms_roles')->insert([
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Full access to all features and content types',
                'permission_slugs' => json_encode([
                    'admin.access',
                    'content-types.view',
                    'content-types.create',
                    'content-types.edit',
                    'content-types.delete',
                    'media.view',
                    'media.upload',
                    'media.edit',
                    'media.delete',
                    'users.view',
                    'users.create',
                    'users.edit',
                    'users.delete',
                    'roles.view',
                    'roles.create',
                    'roles.edit',
                    'roles.delete',
                    'settings.view',
                    'settings.edit',
                    'plugins.view',
                    'plugins.install',
                    'plugins.configure',
                ]),
                'content_type_permissions' => json_encode([
                    '*' => ['view', 'create', 'edit', 'delete', 'publish']
                ]),
                'is_system_role' => true,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Editor',
                'slug' => 'editor',
                'description' => 'Can manage content but not system settings',
                'permission_slugs' => json_encode([
                    'admin.access',
                    'content-types.view',
                    'media.view',
                    'media.upload',
                    'media.edit',
                ]),
                'content_type_permissions' => json_encode([
                    '*' => ['view', 'create', 'edit', 'publish']
                ]),
                'is_system_role' => true,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Author',
                'slug' => 'author',
                'description' => 'Can create and edit own content',
                'permission_slugs' => json_encode([
                    'admin.access',
                    'content-types.view',
                    'media.view',
                    'media.upload',
                ]),
                'content_type_permissions' => json_encode([
                    '*' => ['view', 'create', 'edit_own']
                ]),
                'is_system_role' => true,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Contributor',
                'slug' => 'contributor',
                'description' => 'Can only create content for review',
                'permission_slugs' => json_encode([
                    'admin.access',
                    'content-types.view',
                    'media.view',
                ]),
                'content_type_permissions' => json_encode([
                    '*' => ['view', 'create']
                ]),
                'is_system_role' => true,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cms_role_user');
        Schema::dropIfExists('cms_roles');
    }
};
