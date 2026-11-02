<?php

namespace App\Policies;

use App\Models\ContentType;
use App\Models\User;
use App\Services\Access\AccessService;

/**
 * Who may do what with content entries, in the permission names of App\Services\Access\PermissionRegistry
 * (roles plan §4.3). Roles that still hold the old slugs resolve to the same names.
 *
 * | Permission           | Grants                                                          |
 * |----------------------|-----------------------------------------------------------------|
 * | content.create       | create entries; edit and delete your own drafts                 |
 * | content.edit_own     | edit your own entries, whatever their status                    |
 * | content.edit_all     | edit any entry, and single pages                                |
 * | content.publish      | publish, unpublish, schedule and feature                        |
 * | content.delete       | move to trash and restore: any entry with edit_all, else yours  |
 * | content.force_delete | delete permanently                                              |
 *
 * Every check is limited to the content types allocated to the user (module allocation).
 * Entries are rows of a content table, so they arrive as plain objects with created_by and status.
 * The abilities are registered as "entry.*" gates (AuthorizationServiceProvider).
 */
class ContentEntryPolicy
{
    /**
     * Open this content type at all (its list, entries and settings), given module allocation.
     */
    public function view(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content.view');
    }

    public function create(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content.create');
    }

    public function update(User $user, ContentType $contentType, object $entry): bool
    {
        if ($this->can($user, $contentType, 'content.edit_all')) {
            return true;
        }

        return $this->owns($user, $entry)
            && ($this->can($user, $contentType, 'content.edit_own') || ($this->can($user, $contentType, 'content.create') && $this->isDraft($entry)));
    }

    /**
     * Publish, unpublish, schedule and feature entries.
     */
    public function publish(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content.publish');
    }

    /**
     * Move to trash and restore from trash.
     */
    public function delete(User $user, ContentType $contentType, object $entry): bool
    {
        if ($this->can($user, $contentType, 'content.edit_all') && $this->can($user, $contentType, 'content.delete')) {
            return true;
        }

        return $this->owns($user, $entry)
            && ($this->can($user, $contentType, 'content.delete') || ($this->can($user, $contentType, 'content.create') && $this->isDraft($entry)));
    }

    public function forceDelete(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content.force_delete');
    }

    /**
     * Single types (one-off pages such as an "About" page) belong to the whole site.
     */
    public function updateSingle(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content.edit_all');
    }

    /**
     * Collection-wide settings, such as whether comments are on by default.
     */
    public function manageCollection(User $user, ContentType $contentType): bool
    {
        return $this->can($user, $contentType, 'content_types.manage');
    }

    /**
     * @param  'view'|'create'|'edit'|'delete'  $action
     * @param  'categories'|'tags'  $taxonomy
     */
    public function manageTaxonomy(User $user, ContentType $contentType, string $action, string $taxonomy): bool
    {
        return $this->can($user, $contentType, match ($action) {
            'view' => 'taxonomy.view',
            'create' => 'taxonomy.create',
            'edit' => 'taxonomy.edit_all',
            'delete' => 'taxonomy.delete',
        });
    }

    /**
     * A permission, limited to the content types allocated to the user (roles plan §5).
     */
    private function can(User $user, ContentType $contentType, string $permission): bool
    {
        $access = app(AccessService::class);

        return $access->allows($user, $permission) && $access->mayUseContentType($user, $contentType);
    }

    private function owns(User $user, object $entry): bool
    {
        return isset($entry->created_by) && (int) $entry->created_by === $user->id;
    }

    private function isDraft(object $entry): bool
    {
        return ($entry->status ?? null) === 'draft';
    }
}
