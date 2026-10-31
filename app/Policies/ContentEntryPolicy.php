<?php

namespace App\Policies;

use App\Models\ContentType;
use App\Models\User;

/**
 * Who may do what with content entries (Phase 0 interim rules, built on the existing permissions).
 *
 * | Role        | Create | Edit                 | Publish | Delete / restore     | Permanent delete |
 * |-------------|--------|----------------------|---------|----------------------|------------------|
 * | Super Admin | yes    | any                  | yes     | any                  | yes              |
 * | Admin       | yes    | any                  | yes     | any                  | yes              |
 * | Editor      | yes    | any                  | yes     | any                  | no               |
 * | Author      | yes    | own                  | no      | own                  | no               |
 * | Contributor | yes    | own, while a draft   | no      | own, while a draft   | no               |
 *
 * Entries are rows of a content table, so they arrive as plain objects with created_by and status.
 */
class ContentEntryPolicy
{
    public function create(User $user, ContentType $contentType): bool
    {
        return $user->hasPermission('create-posts');
    }

    public function update(User $user, ContentType $contentType, object $entry): bool
    {
        if ($this->canManageAll($user)) {
            return true;
        }

        return $this->owns($user, $entry)
            && ($user->hasPermission('edit-posts') || ($user->hasPermission('create-posts') && $this->isDraft($entry)));
    }

    /**
     * Publish, unpublish, schedule and feature entries.
     */
    public function publish(User $user, ContentType $contentType): bool
    {
        return $user->hasPermission('publish-posts');
    }

    /**
     * Move to trash and restore from trash.
     */
    public function delete(User $user, ContentType $contentType, object $entry): bool
    {
        if ($this->canManageAll($user) && $user->hasPermission('delete-posts')) {
            return true;
        }

        return $this->owns($user, $entry)
            && ($user->hasPermission('delete-posts') || ($user->hasPermission('create-posts') && $this->isDraft($entry)));
    }

    public function forceDelete(User $user, ContentType $contentType): bool
    {
        return $user->hasPermission('manage-content-types');
    }

    /**
     * Single types (one-off pages such as an "About" page) belong to the whole site.
     */
    public function updateSingle(User $user, ContentType $contentType): bool
    {
        return $user->hasPermission('edit-pages');
    }

    /**
     * Collection-wide settings, such as whether comments are on by default.
     */
    public function manageCollection(User $user, ContentType $contentType): bool
    {
        return $user->hasPermission('manage-content-types');
    }

    /**
     * @param  'view'|'create'|'edit'|'delete'  $action
     * @param  'categories'|'tags'  $taxonomy
     */
    public function manageTaxonomy(User $user, ContentType $contentType, string $action, string $taxonomy): bool
    {
        return $user->hasPermission("{$action}-{$taxonomy}");
    }

    private function canManageAll(User $user): bool
    {
        return $user->hasPermission('publish-posts');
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
