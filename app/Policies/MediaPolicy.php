<?php

namespace App\Policies;

use App\Models\Media;
use App\Models\User;

/**
 * Changing and deleting files: media.edit_all covers every file, media.edit_own only files you
 * uploaded (media.created_by). Viewing and uploading are checked on the routes.
 */
class MediaPolicy
{
    public function update(User $user, Media $media): bool
    {
        return $user->hasPermission('media.edit_all') || ($user->hasPermission('media.edit_own') && $this->owns($user, $media));
    }

    public function delete(User $user, Media $media): bool
    {
        return $user->hasPermission('media.delete') && ($user->hasPermission('media.edit_all') || $this->owns($user, $media));
    }

    private function owns(User $user, Media $media): bool
    {
        return $media->created_by !== null && (int) $media->created_by === $user->id;
    }
}
