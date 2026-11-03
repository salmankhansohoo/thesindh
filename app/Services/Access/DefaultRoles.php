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
 * "editor" and "subscriber" keep their slugs (code and data refer to them) and are shown as
 * Managing Editor and Viewer.
 */
final class DefaultRoles
{
    public const RANKS = [
        'super-admin' => 1,
        'admin' => 2,
        'editor' => 3,
        'section-editor' => 4,
        'author' => 4,
        'reviewer' => 4,
        'translator' => 4,
        'researcher' => 4,
        'media-manager' => 4,
        'seo-manager' => 4,
        'contributor' => 5,
        'subscriber' => 6,
    ];

    /** Roles that existed before 2.1 (their current permissions are mapped, not replaced, in 2.4). */
    public const ORIGINAL = ['super-admin', 'admin', 'editor', 'author', 'contributor', 'subscriber'];

    /** Permissions every role that works in the admin gets, beyond its own list. */
    private const BASE = ['content.view', 'taxonomy.view', 'media.view', 'media.create'];

    /**
     * Every built-in role with its default permissions ("*" = all).
     *
     * @return array<string, array{name: string, description: string, color: string, permissions: list<string>|string}>
     */
    public static function all(): array
    {
        $editorial = ['content.create', 'content.edit_all', 'content.submit', 'content.review', 'content.approve', 'content.publish', 'content.schedule', 'content.delete', 'content.restore',
            'translations.view', 'translations.translate', 'taxonomy.create', 'taxonomy.edit_all', 'taxonomy.delete', 'media.edit_all', 'media.delete', 'comments.view', 'comments.manage'];
        $writer = ['content.create', 'content.edit_own', 'content.submit', 'content.delete', 'content.restore', 'translations.view', 'translations.translate', 'media.edit_own', 'media.delete'];
        $everythingButSystem = array_values(array_diff(PermissionRegistry::all(), ['system.manage']));

        return [
            'super-admin' => ['name' => 'Super Admin', 'description' => 'Full access to everything, including backups and database updates', 'color' => '#dc2626', 'permissions' => '*'],
            'admin' => ['name' => 'Admin', 'description' => 'Runs the site: content, people below Admin, settings', 'color' => '#ef4444', 'permissions' => $everythingButSystem],
            'editor' => ['name' => 'Managing Editor', 'description' => 'Runs the editorial desk: edits, approves and publishes everything', 'color' => '#059669',
                'permissions' => [...$editorial, 'content.export', 'seo.manage', 'audit.view']],
            'section-editor' => ['name' => 'Section Editor', 'description' => 'Edits and publishes the content types allocated to them', 'color' => '#0d9488',
                'permissions' => $editorial],
            'reviewer' => ['name' => 'Reviewer', 'description' => 'Reviews submitted content and requests changes', 'color' => '#0284c7',
                'permissions' => ['content.review']],
            'author' => ['name' => 'Author', 'description' => 'Writes and edits their own articles', 'color' => '#3b82f6',
                'permissions' => $writer],
            'researcher' => ['name' => 'Researcher', 'description' => 'Writes and edits their own articles, with research tools', 'color' => '#2563eb',
                'permissions' => $writer],
            'translator' => ['name' => 'Translator', 'description' => 'Translates published and draft content', 'color' => '#7c3aed',
                'permissions' => ['translations.view', 'translations.translate']],
            'media-manager' => ['name' => 'Media Manager', 'description' => 'Looks after the media library', 'color' => '#ea580c',
                'permissions' => ['media.edit_all', 'media.delete']],
            'seo-manager' => ['name' => 'SEO Manager', 'description' => 'Manages SEO settings and fields', 'color' => '#ca8a04',
                'permissions' => ['seo.manage']],
            'contributor' => ['name' => 'Contributor', 'description' => 'Writes drafts; an editor publishes them', 'color' => '#8b5cf6',
                'permissions' => ['content.create', 'content.submit', 'media.edit_own', 'media.delete']],
            'subscriber' => ['name' => 'Viewer', 'description' => 'Can look around the admin without changing anything', 'color' => '#6b7280',
                'permissions' => []],
        ];
    }

    /**
     * The roles added in 2.1.
     *
     * @return array<string, array{name: string, description: string, color: string, permissions: list<string>|string}>
     */
    public static function added(): array
    {
        return array_diff_key(self::all(), array_flip(self::ORIGINAL));
    }

    /**
     * The permissions a role gets by default.
     *
     * @return list<string>
     */
    public static function permissionsFor(string $slug): array
    {
        $permissions = self::all()[$slug]['permissions'] ?? [];

        return $permissions === '*' ? PermissionRegistry::all() : array_values(array_unique([...self::BASE, ...$permissions]));
    }

    /**
     * Make sure every permission from the registry exists (with its module and action), and that
     * the added roles exist. With $reset, every built-in role gets its defaults back (the
     * Database Updates "Roles & permissions (reset)" action).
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

        foreach (self::all() as $slug => $role) {
            $isAdded = ! in_array($slug, self::ORIGINAL, true);
            if (! $isAdded && ! $reset) {
                continue;
            }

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
                if ($reset) {
                    $model->update(['name' => $role['name'], 'description' => $role['description']]);
                }
                $model->permissions()->sync(Permission::whereIn('slug', self::permissionsFor($slug))->pluck('id'));
            }
        }

        app(AccessService::class)->flush();
    }
}
