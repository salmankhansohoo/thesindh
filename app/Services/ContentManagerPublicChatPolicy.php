<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\GlobalSetting;
use Illuminate\Support\Facades\Schema;

class ContentManagerPublicChatPolicy
{
    /**
     * Whether the floating chat/comments widget should show on a published dynamic entry,
     * combining site setting, collection default, and per-entry override.
     */
    public function shouldShowWidgetForEntry(ContentType $contentType, object $entry): bool
    {
        if (! filter_var(GlobalSetting::getSetting('chat_widget_enabled', true), FILTER_VALIDATE_BOOLEAN)) {
            return false;
        }

        if ($contentType->kind !== 'collection') {
            return true;
        }

        $table = $contentType->table_name;
        $override = null;
        if (Schema::hasColumn($table, 'comments_override')) {
            $raw = $entry->comments_override ?? null;
            $override = is_string($raw) ? strtolower(trim($raw)) : null;
        }

        if ($override === 'hide') {
            return false;
        }

        if ($override === 'show') {
            return true;
        }

        return (bool) data_get($contentType->collection_settings, 'allow_comments', true);
    }

    /**
     * Whether inline comments (CommentSection) should render for a published entry.
     */
    public function shouldAllowCommentsForEntry(ContentType $contentType, object $entry): bool
    {
        if ($contentType->kind !== 'collection') {
            return true;
        }

        $table = $contentType->table_name;
        $override = null;
        if (Schema::hasColumn($table, 'comments_override')) {
            $raw = $entry->comments_override ?? null;
            $override = is_string($raw) ? strtolower(trim($raw)) : null;
        }

        if ($override === 'hide') {
            return false;
        }

        if ($override === 'show') {
            return true;
        }

        return (bool) data_get($contentType->collection_settings, 'allow_comments', true);
    }
}
