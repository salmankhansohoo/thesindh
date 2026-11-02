<?php

namespace App\Services\Access;

use App\Models\CmsRole;
use App\Models\Permission;
use Illuminate\Support\Facades\Schema;

/**
 * The built-in roles and their default permissions (roles plan §6, owner decision A6, 3 Nov).
 *
 * Ranks decide who may manage whom: lower is more powerful, and users can only manage users and
 * roles of a strictly lower rank (Super Admin > Admin > Managing Editor > everyone else).
 *
 * The six original roles (super-admin, admin, editor, author, contributor, subscriber) still hold
 * their old permission names until milestone 2.4 moves them over; the roles added in 2.1 use the
 * new names from the start.
 */
final class DefaultRoles
{
    public const RANKS = [
        'super-admin' => 1,
        'admin' => 2,
        'editor' => 3,
        'managing-editor' => 3,
        'section-editor' => 4,
        'author' => 4,
        'reviewer' => 4,
        'translator' => 4,
        'researcher' => 4,
        'media-manager' => 4,
        'seo-manager' => 4,
        'contributor' => 5,
        'subscriber' => 6,
        'viewer' => 6,
    ];

    /** Permissions every role that works in the admin gets, beyond its own list. */
    private const BASE = ['content.view', 'taxonomy.view', 'media.view', 'media.create'];

    /**
     * The roles added in 2.1, with their default permissions.
     *
     * @return array<string, array{name: string, description: string, color: string, permissions: list<string>}>
     */
    public static function added(): array
    {
        $editorial = ['content.create', 'content.edit_all', 'content.submit', 'content.review', 'content.approve', 'content.publish', 'content.schedule', 'content.delete', 'content.restore',
            'translations.view', 'translations.translate', 'taxonomy.create', 'taxonomy.edit_all', 'taxonomy.delete', 'media.edit_all', 'media.delete', 'comments.view', 'comments.manage'];
        $writer = ['content.create', 'content.edit_own', 'content.submit', 'content.delete', 'content.restore', 'translations.view', 'translations.translate', 'media.edit_own', 'media.delete'];

        return [
            'managing-editor' => ['name' => 'Managing Editor', 'description' => 'Runs the editorial desk: edits, approves and publishes everything', 'color' => '#059669',
                'permissions' => [...$editorial, 'content.export', 'seo.manage', 'audit.view']],
            'section-editor' => ['name' => 'Section Editor', 'description' => 'Edits and publishes the content types allocated to them', 'color' => '#0d9488',
                'permissions' => $editorial],
            'reviewer' => ['name' => 'Reviewer', 'description' => 'Reviews submitted content and requests changes', 'color' => '#0284c7',
                'permissions' => ['content.review']],
            'translator' => ['name' => 'Translator', 'description' => 'Translates published and draft content', 'color' => '#7c3aed',
                'permissions' => ['translations.view', 'translations.translate']],
            'researcher' => ['name' => 'Researcher', 'description' => 'Writes and edits their own articles, with research tools', 'color' => '#2563eb',
                'permissions' => $writer],
            'media-manager' => ['name' => 'Media Manager', 'description' => 'Looks after the media library', 'color' => '#ea580c',
                'permissions' => ['media.edit_all', 'media.delete']],
            'seo-manager' => ['name' => 'SEO Manager', 'description' => 'Manages SEO settings and fields', 'color' => '#ca8a04',
                'permissions' => ['seo.manage']],
            'viewer' => ['name' => 'Viewer', 'description' => 'Can look around the admin without changing anything', 'color' => '#6b7280',
                'permissions' => []],
        ];
    }

    /**
     * Make sure every permission from the registry exists (with its module and action), and that
     * the added roles exist. Existing roles keep their permissions unless $reset is true.
     */
    public static function install(bool $reset = false): void
    {
        $hasModuleColumns = Schema::hasColumn('permissions', 'module');

        foreach (PermissionRegistry::MODULES as $module => $definition) {
            foreach ($definition['actions'] as $index => $action) {
                $slug = "{$module}.{$action}";
                Permission::updateOrCreate(['slug' => $slug], array_filter([
                    'name' => PermissionRegistry::label($slug),
                    'group' => $definition['label'],
                    'description' => PermissionRegistry::label($slug),
                    'is_active' => true,
                    'sort_order' => $index,
                    'module' => $hasModuleColumns ? $module : null,
                    'action' => $hasModuleColumns ? $action : null,
                ], fn ($value) => $value !== null));
            }
        }

        foreach (self::added() as $slug => $role) {
            $model = CmsRole::firstOrCreate(['slug' => $slug], [
                'name' => $role['name'],
                'description' => $role['description'],
                'color' => $role['color'],
                'is_default' => false,
                'is_active' => true,
                'is_system_role' => true,
                'sort_order' => self::RANKS[$slug] * 10,
                'level' => self::RANKS[$slug],
            ]);

            if ($model->wasRecentlyCreated || $reset) {
                $ids = Permission::whereIn('slug', array_values(array_unique([...self::BASE, ...$role['permissions']])))->pluck('id');
                $model->permissions()->sync($ids);
            }
        }

        app(AccessService::class)->flush();
    }
}
