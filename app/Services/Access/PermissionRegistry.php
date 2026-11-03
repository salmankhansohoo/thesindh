<?php

namespace App\Services\Access;

/**
 * Every permission the CMS checks, defined in code (roles plan §4). A permission is
 * "{module}.{action}", for example content.publish. Admins compose roles from these; they don't
 * invent new ones, because only code that checks a permission gives it meaning.
 *
 * The old slugs (publish-posts, edit-users …) stay valid while roles still hold them: LEGACY maps
 * each one to the new permissions it grants, the first being its main meaning. A check for an old
 * slug passes on that main permission (or a broader one listed in ALSO_SATISFIES), so holding
 * content.review does not count as publish-posts.
 */
final class PermissionRegistry
{
    /** Modules and the actions that apply to each, with plain labels for the matrix screens. */
    public const MODULES = [
        'content' => ['label' => 'Content', 'actions' => ['view', 'create', 'edit_own', 'edit_assigned', 'edit_all', 'submit', 'review', 'approve', 'publish', 'schedule', 'delete', 'restore', 'force_delete', 'export']],
        'taxonomy' => ['label' => 'Categories and tags', 'actions' => ['view', 'create', 'edit_all', 'delete']],
        'media' => ['label' => 'Media library', 'actions' => ['view', 'create', 'edit_own', 'edit_all', 'delete']],
        'content_types' => ['label' => 'Content types', 'actions' => ['manage']],
        'comments' => ['label' => 'Comments', 'actions' => ['view', 'manage']],
        'users' => ['label' => 'Users', 'actions' => ['view', 'create', 'edit_all', 'delete', 'manage', 'export']],
        'roles' => ['label' => 'Roles and permissions', 'actions' => ['view', 'manage']],
        'teams' => ['label' => 'Teams', 'actions' => ['view', 'manage']],
        'languages' => ['label' => 'Languages', 'actions' => ['view', 'manage']],
        'fonts' => ['label' => 'Fonts', 'actions' => ['view', 'manage']],
        'translations' => ['label' => 'Translations', 'actions' => ['view', 'translate', 'manage']],
        'seo' => ['label' => 'SEO', 'actions' => ['manage']],
        'appearance' => ['label' => 'Appearance', 'actions' => ['manage']],
        'settings' => ['label' => 'Settings', 'actions' => ['view', 'manage']],
        'audit' => ['label' => 'Audit log and login history', 'actions' => ['view', 'export']],
        'system' => ['label' => 'Backups and database updates', 'actions' => ['manage']],
        'chat' => ['label' => 'Live chat', 'actions' => ['view', 'manage']],
        'analytics' => ['label' => 'Analytics', 'actions' => ['view']],
    ];

    public const ACTION_LABELS = [
        'view' => 'View',
        'create' => 'Create',
        'edit_own' => 'Edit own',
        'edit_assigned' => 'Edit assigned',
        'edit_all' => 'Edit all',
        'submit' => 'Submit for review',
        'review' => 'Review',
        'approve' => 'Approve',
        'publish' => 'Publish',
        'schedule' => 'Schedule',
        'delete' => 'Delete',
        'restore' => 'Restore',
        'force_delete' => 'Delete permanently',
        'export' => 'Export',
        'translate' => 'Translate',
        'manage' => 'Manage',
    ];

    /** Old slug => the new permissions a role holding it gets; the first is its main meaning. */
    public const LEGACY = [
        'access-admin' => [],
        'view-dashboard' => [],
        'access-content-manager' => ['content.view'],
        'view-posts' => ['content.view'],
        'view-pages' => ['content.view'],
        'create-posts' => ['content.create', 'content.submit'],
        'create-pages' => ['content.create', 'content.submit'],
        'edit-posts' => ['content.edit_own'],
        'edit-pages' => ['content.edit_all'],
        // Under the Phase 0 rules, publishing also meant editing, deleting and moderating everything.
        'publish-posts' => ['content.publish', 'content.schedule', 'content.edit_all', 'content.review', 'content.approve', 'comments.view', 'comments.manage'],
        'publish-pages' => ['content.publish', 'content.schedule', 'content.edit_all', 'content.review', 'content.approve', 'comments.view', 'comments.manage'],
        'delete-posts' => ['content.delete', 'content.restore'],
        'delete-pages' => ['content.delete', 'content.restore'],
        'manage-content-types' => ['content_types.manage', 'content.force_delete'],
        'view-categories' => ['taxonomy.view'],
        'create-categories' => ['taxonomy.create'],
        'edit-categories' => ['taxonomy.edit_all'],
        'delete-categories' => ['taxonomy.delete'],
        'view-tags' => ['taxonomy.view'],
        'create-tags' => ['taxonomy.create'],
        'edit-tags' => ['taxonomy.edit_all'],
        'delete-tags' => ['taxonomy.delete'],
        'view-media' => ['media.view'],
        'upload-media' => ['media.create'],
        'edit-media' => ['media.edit_all'],
        'delete-media' => ['media.delete'],
        'view-users' => ['users.view'],
        'create-users' => ['users.create'],
        'edit-users' => ['users.edit_all'],
        'delete-users' => ['users.delete'],
        'manage-users' => ['users.manage'],
        'view-roles' => ['roles.view'],
        'create-roles' => ['roles.manage'],
        'edit-roles' => ['roles.manage'],
        'delete-roles' => ['roles.manage'],
        'manage-roles' => ['roles.manage'],
        'view-permissions' => ['roles.view'],
        'create-permissions' => ['roles.manage'],
        'edit-permissions' => ['roles.manage'],
        'delete-permissions' => ['roles.manage'],
        'manage-permissions' => ['roles.manage'],
        'view-teams' => ['teams.view'],
        'create-teams' => ['teams.manage'],
        'edit-teams' => ['teams.manage'],
        'delete-teams' => ['teams.manage'],
        'manage-teams' => ['teams.manage'],
        'view-fonts' => ['fonts.view'],
        'upload-fonts' => ['fonts.manage'],
        'edit-fonts' => ['fonts.manage'],
        'delete-fonts' => ['fonts.manage'],
        'manage-fonts' => ['fonts.manage'],
        'view-languages' => ['languages.view'],
        'manage-languages' => ['languages.manage'],
        'delete-languages' => ['languages.manage'],
        'view-translations' => ['translations.view'],
        'manage-translations' => ['translations.manage', 'translations.view', 'translations.translate'],
        'delete-translations' => ['translations.manage'],
        'view-settings' => ['settings.view'],
        'edit-settings' => ['settings.manage'],
        'manage-settings' => ['settings.manage', 'chat.view', 'chat.manage'],
        'manage-appearance' => ['appearance.manage'],
        'view-personalisation' => ['appearance.manage'],
        'view-audits' => ['audit.view'],
        'view-login-history' => ['audit.view'],
        'manage-backups' => ['system.manage'],
    ];

    /** Old slug => broader new permissions that also satisfy a check for it. */
    public const ALSO_SATISFIES = [
        'edit-posts' => ['content.edit_all'],
        'edit-media' => ['media.edit_own'],
    ];

    /**
     * Every new permission, "module.action".
     *
     * @return list<string>
     */
    public static function all(): array
    {
        $all = [];
        foreach (self::MODULES as $module => $definition) {
            foreach ($definition['actions'] as $action) {
                $all[] = "{$module}.{$action}";
            }
        }

        return $all;
    }

    public static function isPermission(string $slug): bool
    {
        return in_array($slug, self::all(), true);
    }

    public static function isLegacy(string $slug): bool
    {
        return array_key_exists($slug, self::LEGACY);
    }

    /**
     * The permissions a held slug grants: the new ones for an old slug, otherwise the slug itself
     * (including custom slugs created before permissions came from code).
     *
     * @return list<string>
     */
    public static function grants(string $slug): array
    {
        return self::isLegacy($slug) ? self::LEGACY[$slug] : [$slug];
    }

    /**
     * The new permissions that satisfy a check for this slug (any one is enough).
     *
     * @return list<string>
     */
    public static function satisfiedBy(string $slug): array
    {
        if (! self::isLegacy($slug)) {
            return [$slug];
        }

        $main = array_slice(self::LEGACY[$slug], 0, 1);

        return array_values(array_unique([...$main, ...(self::ALSO_SATISFIES[$slug] ?? [])]));
    }

    /**
     * The matrix screens' layout: modules (rows) with their actions, and every action (columns).
     *
     * @return array{modules: list<array{key: string, label: string, actions: list<string>}>, actions: list<array{key: string, label: string}>}
     */
    public static function matrix(): array
    {
        return [
            'modules' => collect(self::MODULES)->map(fn ($definition, $key) => ['key' => $key, 'label' => $definition['label'], 'actions' => $definition['actions']])->values()->all(),
            'actions' => collect(self::ACTION_LABELS)->map(fn ($label, $key) => ['key' => $key, 'label' => $label])->values()->all(),
        ];
    }

    /**
     * Held slugs (old or new) as the new permissions they amount to, for showing in the matrix.
     *
     * @param  iterable<string>  $slugs
     * @return list<string>
     */
    public static function normalise(iterable $slugs): array
    {
        return collect($slugs)->flatMap(fn (string $slug) => self::grants($slug))
            ->filter(fn (string $slug) => self::isPermission($slug))->unique()->sort()->values()->all();
    }

    public static function label(string $permission): string
    {
        [$module, $action] = explode('.', $permission, 2) + [1 => ''];

        return (self::MODULES[$module]['label'] ?? $module).': '.(self::ACTION_LABELS[$action] ?? $action);
    }
}
