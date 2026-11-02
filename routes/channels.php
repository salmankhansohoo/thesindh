<?php

use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
|
| Here you may register all of the event broadcasting channels that your
| application supports. The given channel authorization callbacks are
| used to check if an authenticated user can listen to the channel.
|
*/

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Admin chat channel: the staff who can open the Chat screen (same permission as its sidebar entry).
Broadcast::channel('admin.chat', function ($user) {
    return $user && ($user->isSuperAdmin() || $user->hasPermission('manage-settings'));
});

// Visitor chat channels (chat.{key}) are public but unguessable: see ChatConversation::broadcastChannelFor().

