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

// Admin chat channel - only authenticated admins can access
Broadcast::channel('admin.chat', function ($user) {
    // Check if user is admin
    if (!$user) {
        return false;
    }
    
    // Check if user has admin role or permission
    $hasAdminRole = method_exists($user, 'hasRole') && $user->hasRole('admin');
    $hasAdminPermission = method_exists($user, 'hasPermissionTo') && $user->hasPermissionTo('access-admin');
    
    return $hasAdminRole || $hasAdminPermission;
});

